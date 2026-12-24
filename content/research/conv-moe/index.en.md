---
title: "Mixture of Experts in Convolutional Networks"
date: 2026-11-09
aliases: ["/projects/conv-moe/"]
draft: false
description: "Mixture of experts for multi-domain MRI reconstruction during my master's, and an attempt after graduation to make it a building block of convolutions, which ended in a negative result."
summary: "Mixture of experts for multi-domain MRI reconstruction during my master's, and an attempt after graduation to make it a building block of convolutions, which ended in a negative result."
tags: ["Mixture of Experts", "MRI Reconstruction", "Deep Learning", "Triton", "Negative Result"]
categories: ["Deep Learning"]
ShowToc: true
TocOpen: false
hidemeta: false
comments: false
searchHidden: false
---

During my master's, I studied how a single reconstruction network should allocate its capacity when the training data are highly heterogeneous. Clinical MRI data span many contrasts, anatomies and scanning centers, and a single network trained on the mixture suffers interference from the other domains on some of them. More parameters usually improve general reconstruction quality, but enlarging a model without limit is expensive. Mixture of experts (MoE) offers another way to add capacity: the model holds several sets of parameters, and a router activates only some of them for each input, so the capacity grows while the computation per input stays about the same. This article collects my work on MoE in convolutional networks, from experts routed per sample in MRI reconstruction to Confork, an attempt after graduation to make MoE a building block of convolutions, and the negative result of the latter.

## Sample-wise routing in MRI reconstruction

All of these works build on the end-to-end variational network E2E-VarNet ([Sriram et al., MICCAI 2020](https://arxiv.org/abs/2004.06688)), whose reference implementation is in facebookresearch's [fastMRI](https://github.com/facebookresearch/fastMRI) repository ([`fastmri/models/varnet.py`](https://github.com/facebookresearch/fastMRI/blob/main/fastmri/models/varnet.py)). E2E-VarNet unrolls iterative reconstruction into a series of cascades. Each cascade alternates a data-consistency step based on the physical model with a convolutional denoising network, and the estimation of the coil sensitivity maps is trained end to end along with them. All the MoE changes go into the denoising network; the data-consistency part stays unchanged.

The first attempt was [Moero](https://github.com/5o1/Moero) for the CMRxRecon2025 challenge. It extends VarNet into a grid of branches. The frequencies of the tokens of a VQ codebook (a normalized histogram) serve as clustering features, and the cluster decides which branch the next cascade uses, so each forward pass activates a single path: the parameter count grows while memory use stays about the same. This scheme did not produce a positive result. In the challenge paper at STACOM 2025, [Branch Learning in MRI](https://arxiv.org/abs/2512.20330), the 4-branch Moero still had a slightly lower SSIM than the baseline after 24 epochs, and sparse routing cut training throughput by about a third, so one experiment took more than four days. The team placed 6th and 7th (out of 10 teams each) in the two regular tasks, multi-center generalization and multi-disease; the scores came from careful changes to the training loop and from a better sampling strategy in the dataloader.

The sampling strategy deals with the very uneven numbers of samples across groups in the training set. The CMRxRecon2025 data come from several centers and scanners and cover several imaging modalities, and the amount of data differs greatly between groups. I grouped the training files by three rules: imaging modality, scanning center, and a fine group determined jointly by fields such as modality, center and scanner. Let the training set contain \(N\) files, let rule \(r\) divide them into \(G_r\) groups, and let \(n_r(i)\) be the number of files in the group of file \(i\). The sampling weight of file \(i\) is then

$$
\begin{aligned}
s_i &= \prod_{r} \bigl[\,1 + m\,(\mu_r / n_r(i) - 1)\,\bigr] \\
w_i &= \operatorname{round}\bigl(\operatorname{clip}(s_i,\ 1,\ 8)\bigr)
\end{aligned}
$$

where \(\mu_r = N/G_r\) is the mean group size under rule \(r\). Its ratio to the size of the file's group is an inverse-frequency weight, which exceeds 1 for groups smaller than average. The coefficient \(m\) interpolates between no adjustment (\(m=0\)) and full inverse-frequency adjustment (\(m=1\)); I used \(m=0.8\). The weights from the three rules are multiplied, so a sample that belongs to a minority along several dimensions at once receives a higher weight. The product is then clipped to the range 1 to 8 and rounded, and each file appears \(w_i\) times in the training list. The lower bound of 1 keeps every file of a large group at least once, so the adjustment only oversamples minority groups; the upper bound of 8 limits how often the rarest samples are repeated.

This result made me look at Moero again. Resampling and sample-wise routed MoE both first divide the samples into groups and then allocate training resources to each group. Resampling, built on a similar idea, gave a positive result, while MoE did not. At the time I had not studied MoE in depth and could not work out why, and this question is what led me to continue this line of work after the challenge. Looking back, the two differ in what they allocate. The table below compares them.

| | Resampling | Sample-wise routed MoE |
|---|---|---|
| What is allocated | Training data | Parameters |
| Parameter sharing | All groups share one set of parameters | Each expert is trained mainly on the samples routed to it |
| Training signal for minority groups | Minority samples are reused and also benefit from the common structure learned from other groups | Comes mainly from the samples routed to the same expert |
| Model capacity | Unchanged | Grows with the number of experts, but needs enough training to be used |
| Training cost | No increase | Throughput drops by about a third |

This difference suggests a possible explanation, which has not been tested experimentally. Resampling allocates training data: all groups share one set of parameters, minority samples are reused, and they also benefit from the common structure learned from the other groups. MoE allocates parameters: each expert is trained mainly on the samples routed to it, so with a fixed training budget, the more experts there are, the fewer updates each expert receives. The data in the challenge paper fit this explanation. At epoch 12, the baseline reached an SSIM of 0.836, while the 2-branch and 4-branch Moero reached 0.828 and 0.806, so more branches gave worse results. After that the baseline's loss barely decreased, while the loss of the 4-branch Moero kept falling slowly and its SSIM recovered to 0.834 by epoch 24. Under this explanation, the capacity added by MoE needs enough training to be used, but sparse routing slowed training down, and Moero did not get that far within the time of the challenge.

The later MoE-UNet ([ISMRM 2026](https://echo.ismrm.org/abstracts/view/2ca9e79c-e740-494f-b8b3-de785c825ce4)) and MoRE ([EMBC 2026](https://arxiv.org/abs/2606.01784)) switched to a learned router. The denoising network is a U-Net whose encoder is shared by all experts, so every sample takes part in training it, and each expert is a decoder head. In form this is the structure of multi-task learning with a shared encoder and a separate decoder head per task, except that a router decides which head a sample goes to. The MoRE router reads the multi-scale features of the encoder layers and passes them through two channel attention blocks, global average pooling and an MLP to obtain a weight for each expert. It then takes the top-k, and only the selected decoders are activated, so the model capacity grows with the number of experts while the computation does not grow in proportion. Routing is per sample and needs no domain labels. The MoE-UNet in the ISMRM abstract uses an orthogonal prototype router, which takes the cosine similarity between the features and a set of expert prototypes as the routing scores. Its problem was that the routing weights tended to fall midway between two orthogonal prototypes, so the samples were hard to separate.

{{< figure src="more_framework.png" link="more_framework.png" caption="Structure of MoRE (click to enlarge): (a) the denoising network, made of a shared encoder, several expert decoders and a router, (b) the router, (c) the channel attention block (CAB). Figure from the EMBC 2026 paper." >}}

On fastMRI multi-coil brain and knee data with 8× undersampling, MoRE was trained with the same hyperparameters as E2E-VarNet and PromptMR-plus and had the highest PSNR in six of the seven contrasts and anatomies. A t-SNE of the routing embeddings shows that samples of different contrasts, and with or without fat suppression, fall into different regions without any labels, so the experts specialized by modality.

{{< figure src="more_tsne.png" caption="t-SNE of the routing embeddings: the five brain contrasts on the left, knee images with and without fat suppression on the right." >}}

## Training the router

Most of my attempts during the master's did not succeed. The part I consider worth keeping is the way the router is trained, which I designed bit by bit without help from agents. MoE-UNet and MoRE both use it, and the later Confork kept it. A router trained without supervision easily falls into self-reinforcement: if one expert gains a slight edge early in training, the router sends it more samples, its training pulls further ahead, the other experts gradually stop being selected, and the model degenerates into a dense network that uses only a few experts. MRI reconstruction is also limited by GPU memory, and the batch size is often only 1, so load statistics from a single batch mean almost nothing. The designs below address these two problems.

### Load-balancing loss

The load-balancing loss takes the form used in Switch Transformer:

$$
\mathcal{L}_{\text{bal}} = \frac{E}{K} \sum_{j=1}^{E} f_j P_j
$$

where \(E\) is the number of experts, \(K\) the number of experts activated per sample, \(f_j\) the selection frequency of expert \(j\), and \(P_j\) the mean of the routing probabilities \(p_{i,j}\) that the samples assign to expert \(j\). \(f_j\) carries no gradient, and the loss lowers the routing probabilities of frequently selected experts through \(P_j\). Switch Transformer uses the fraction of samples dispatched to each expert in the current batch as \(f_j\). I replaced it with an EMA of the number of times each expert is actually selected, so that the statistics come from the history of training instead of the current batch:

$$
c_j \leftarrow \gamma\, c_j + (1-\gamma)\, u_j, \qquad f_j = \frac{c_j}{\sum_{k} c_k}
$$

where \(u_j\) is the number of times expert \(j\) is selected in the current batch and \(\gamma\) is the decay rate.

\(P_j\) is computed over a pseudo-batch. With a batch size of 1, a batch holds a single sample, whose routing probabilities say nothing about the load. The router therefore caches the input features of the last several steps; at each step the current router rescores the current batch together with the cache, and the mean is taken over this pseudo-batch. In my experience a cache of 30 to 50 batches works well. Late in training the gradients are small, and the difference between the cached features and the current ones is negligible.

The gradient of the loss can only change the routing probabilities step by step. To correct a bias in the selections more directly, the router adds a balance prior \(\pi_j = -\beta \log f_j\) to each expert's score before the softmax and the top-k, so that rarely used experts get a direct bonus; \(\beta\) controls the strength of the prior.

### Sparsity loss

The load-balancing loss asks for an even load overall, while the routing of each individual sample should be decisive, which calls for a sparsity loss. MoRE uses entropy and minimizes the routing entropy of each sample:

$$
\mathcal{L}_{\text{ent}} = -\frac{1}{B} \sum_{i=1}^{B} \sum_{j=1}^{E} p_{i,j} \log p_{i,j}
$$

where \(B\) is the size of the pseudo-batch. It pushes the probability of each sample onto a single expert, and when \(K>1\) this suppresses cooperation among the selected experts.

To avoid this, my later unpublished work, including Confork described below, uses a tail-sparsity loss, the total probability that falls on the experts that are not selected:

$$
\mathcal{L}_{\text{tail}} = \frac{1}{B} \sum_{i=1}^{B} \Bigl(1 - \sum_{k \in \mathrm{TopK}(p_i)} p_{i,k}\Bigr)
$$

When the softmax distribution is too flat, much of the probability falls on experts that will not be activated. This probability and its gradient are discarded, and the gate weights of the selected experts become ambiguous. The tail-sparsity loss only lowers the probability outside the top-k and does not require the probability to concentrate on one expert. Once the probability of the unselected experts is small, \(P_j\) in the load-balancing loss also comes closer to the actual assignment.

### z-loss

The z-loss penalizes the square of the log-sum-exp of the routing scores, which limits their magnitude:

$$
\mathcal{L}_{z} = \frac{1}{B} \sum_{i=1}^{B} \Bigl(\log \sum_{j=1}^{E} e^{z_{i,j}}\Bigr)^2
$$

where \(z_{i,j}\) is the routing score of sample \(i\) for expert \(j\). Without it, training was unstable: when training continued from a checkpoint on a new dataset, the distribution shift made the routing scores grow quickly, and NaNs appeared right away. With the z-loss this no longer happened.

### Training schedule

During training, I add Gaussian noise scaled by a temperature \(\tau\) to the scores used for the top-k selection. The noise affects only the selection and does not enter the gate weights. \(\tau\) is annealed linearly from 1.0 to 0.01, so that early on every expert receives enough samples and later the assignment settles down.

The three losses are added with weights:

$$
\mathcal{L}_{\text{router}} = \lambda_{\text{bal}} \mathcal{L}_{\text{bal}} + \lambda_{\text{sp}} \mathcal{L}_{\text{sp}} + \lambda_{z} \mathcal{L}_{z}
$$

where \(\mathcal{L}_{\text{sp}}\) is the sparsity loss, which is \(\mathcal{L}_{\text{ent}}\) in MoRE. In MoRE, \(\lambda_{\text{bal}}\) decays from 0.1 to 0.001, and \(\lambda_{\text{sp}}\) and \(\lambda_z\) are fixed at 0.005 and 0.001. The method is sensitive to \(\lambda_{\text{bal}}\). With an initial value below 0.1, routing always collapses to a single expert. Annealing only lowers the weight further, so with too low an initial value, collapse becomes more likely the longer training runs. With too high an initial value, training slows down and the reconstruction falls below that of a dense network.

The router input is detached from the computation graph, so the routing losses do not propagate into the backbone: in MoRE I found that letting the backbone accommodate the routing badly hurts its reconstruction performance. All these losses arise deep inside the network, and I wrote [TorchExtraContext]({{< relref "/research/torchextractx" >}}) to carry them out.

### Load-balancing curves

To watch the state of the routing, I track the number of times \(u_j\) that each expert is selected in each batch with two metrics. The coefficient of variation is the ratio of the standard deviation of these counts to their mean, and measures the difference in load between experts:

$$
\mathrm{CV} = \frac{\sigma(u)}{\mu(u)}
$$

Routing focus is obtained by normalizing the Shannon entropy of the selection distribution:

$$
\begin{aligned}
H &= -\sum_{j=1}^{E} q_j \ln q_j, \qquad q_j = \frac{u_j}{\sum_{k} u_k} \\
F &= \frac{\ln E - H}{\ln E - \ln K}
\end{aligned}
$$

When all experts are used evenly, \(H = \ln E\) and \(F = 0\); when only the same \(K\) experts are ever used, \(H = \ln K\) and \(F = 1\). The figure below shows both curves from one MoRE training run.

{{< figure src="load_balance_en.png" link="load_balance_en.png" caption="Load-balancing curves from one MoRE training run: the coefficient of variation CV of the expert load on the left, routing focus F (Shannon redundancy) on the right; solid lines for the training set, dashed lines for the validation set." >}}

On the training set, CV stays close to 0 most of the time, so the experts carry about the same load. At about iteration 55,000 both metrics jump at once, which marks a collapse of the load balance. CV then falls back to about 0.05 under the effect of the loss, and \(F\) settles at about 0.11 without rising further.

On the validation set, both metrics start high, with CV at about 1.1. They reach their lowest point around iteration 30,000, with CV at about 0.2 and \(F\) close to 0, and then fluctuate at a higher level. The validation set is less balanced than the training set, but the balance learned on the training set carries over to unseen data to some extent.

These curves are the positive result of this training method: without any labels, the router kept the load balanced throughout training and recovered from a collapse.

## Confork: convolutional experts routed per pixel

MoRE uses its router to distribute samples among several decoder heads, so the granularity of its MoE is a whole decoder. After graduation, we tried to push MoE inside every convolution layer, the way MoE layers work in Transformers, and make it a building block for scaling the capacity of convolutional networks. This is Confork.

`Confork2d` is a drop-in replacement for `nn.Conv2d`, and the figure below shows its structure. The upper branch is the original convolution \(W\), and the lower part is the new expert branch: at each position of the output feature map, the router selects \(K\) experts, only these experts are computed, and their outputs are weighted by the gates and added to the output of the original convolution.

Below, \(K/E\) denotes a routing configuration: \(E\) is the size of the expert pool in each layer and \(K\) is the number of experts activated at each position. For example, 1/4 means that each layer has 4 experts and each position selects 1 of them.

{{< figure src="confork_layer_en.svg" link="confork_layer_en.svg" caption="Structure of a Confork layer (click to enlarge). The colored grid at the bottom right illustrates a routing result; the color of each position is the expert it selected." >}}

Written as a formula, the value at each position of the output feature map is

$$
y = W * x + \sum_{e \in \mathrm{TopK}} g_e\, B_e \bigl(C_e * (A x)\bigr)
$$

where \(*\) denotes convolution, \(\mathrm{TopK}\) the experts selected at that position, and \(g_e\) their gate weights, which sum to 1.

If every expert were a full convolution, the parameters and the computation would multiply with the number of experts. Each Confork expert is therefore a low-rank correction \(\Delta W_e = B_e C_e A\) of the original convolution, a Tucker-2 decomposition of the kernel. \(A\) is a 1×1 convolution shared by all experts that compresses the input channels to \(r\); \(C_e\) is the expert's own \(k\times k\) convolution, which processes the spatial neighborhood on the \(r\) channels; \(B_e\) is the expert's own 1×1 convolution, which restores the output channels. Their product is a kernel with the same shape as \(W\), and each expert on its own is a LoRA of \(W\). Take a 3×3 convolution with 256 input and 256 output channels: the original convolution has 589,824 parameters. With \(r = 32\), each expert has only 17,408 parameters, about 3% of the original, and 4 experts plus the shared \(A\) have 77,824 parameters, about 13%.

\(B_e\) is initialized to zero, so the expert branch outputs zero at the start of training. After `from_conv2d` replaces the convolutions of a pretrained network with Confork layers, the output of the whole network is exactly the same as before, and training starts from the results of the original network:

```python
conv = nn.Conv2d(64, 128, 3, stride=2, padding=1)
layer = Confork2d.from_conv2d(conv, rank=8, num_experts=4, top_k=1)
```

Zero initialization has a side effect. In the expert kernel \(B_e C_e A\), the gradients that reach \(C_e\) and \(A\) both pass through \(B_e\), which starts at zero and grows slowly. When the experts were trained with SGD together with the backbone on NYUv2, the relative gradient of \(C_e\), in the middle of the expert, was 300 to 400 times smaller than that of the backbone. After 150 epochs, the experts' correction to the kernel was only 0.14% of the original convolution, and in a 500-epoch run, weight decay even outweighed the gradient from the data after epoch 300. The update size of Adam-type optimizers does not depend on the magnitude of the gradient, so we put the parameters added by Confork into a separate AdamW optimizer without weight decay. With AdamW, the experts' correction grew to 6% to 21% of the original convolution and was still growing. All later experiments kept this setting.

For sparse activation to actually save computation, the outputs of all experts cannot be computed first and then filtered by the gates. Confork first groups the positions by expert according to the routing result, and each expert processes only the positions that selected it, so the computation per position grows with \(K\) and does not depend on the total number of experts \(E\). The sparse operators are written in Triton on the GPU, and on the CPU they are C++ operators compiled on first use.

Even though only the selected experts are computed, a Confork layer is still slower than a plain convolution. Each layer additionally performs routing, grouping and several small convolutions; after optimization, one training step of a single layer still launches 85 GPU kernels, against 20 for a plain convolution. On ESANet (RTX 4090, batch size 8, 168 spatial convolutions replaced), a training step takes 4.2 times as long as with plain convolutions; when CUDA graphs remove the kernel launch overhead, the ratio drops to 1.52. In the ImageNet continued-training experiment, excluding data loading, Confork with rank 64 took about 0.72 s per step and the plain network about 0.24 s.

The router reads the output \(Ax\) of the shared projection, and the gradient is stopped before it enters the router. A convolution gives the routing scores of each position for the experts, and its window covers all the positions that the base convolution reads. The router is trained with the methods of the previous section: the gradients of the load-balancing loss, the tail-sparsity loss and the z-loss are injected directly into the routing scores during the backward pass, so the training loop needs no extra loss terms. This is the method added at the end of the [TorchExtraContext]({{< relref "/research/torchextractx" >}}) article. With per-pixel routing, a batch has tens of thousands of positions, too many to cache as a whole, so the pseudo-batch instead caches a random subset of positions at each step.

The selection frequency \(f_j\) in the load-balancing loss can be counted in two ways. The method of the previous section counts selections: \(u_j\) is the number of positions in the current batch that select expert \(j\), and \(f_j\) is the normalized EMA of \(u_j\). The other method replaces \(u_j\) with the sum \(\sum_i p_{i,j}\) of the routing probabilities that the positions assign to expert \(j\), which measures the mean routing probability. When porting the method, we used the latter for a while. In an exploratory ESANet experiment, 122 of 128 layers selected the same expert at every position, yet the load-balancing metric computed from the mean routing probabilities showed perfect balance.

The table below shows why with an example. Suppose the routing configuration is 1/4 and every position has the same routing probabilities:

| Expert | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Routing probability at each position | 0.26 | 0.25 | 0.25 | 0.24 |
| Mean routing probability | 0.26 | 0.25 | 0.25 | 0.24 |
| Share of selections | 1 | 0 | 0 | 0 |

The mean routing probabilities of the experts are almost equal, which looks perfectly balanced. Yet every position selects expert 1, whose probability is slightly higher, so counted by selections the whole load falls on one expert. When the routing probabilities are close to uniform, the mean routing probability does not reflect the actual assignment; only after switching back to selection counts could the load-balancing loss see this collapse.

## Experiments and negative results

The experiments followed criteria registered in advance, and each group used a single random seed. On the indoor semantic segmentation dataset NYUv2, with ESANet trained for 500 epochs, plain convolutions, Confork adding experts with 1/4 routing (C4), and a version that replaces the convolutions with experts of equal parameter count, also with 1/4 routing, and trains from scratch (M4) reached mIoUs of 49.12, 49.01 and 45.49. The added experts brought no gain, and the replacement version was clearly worse. Diagnosing M4 revealed drifting scales of the intermediate activations, saturated routing probabilities and vanishing balance gradients. When each layer was first trained to imitate the plain convolution and then put back into the network, the result was 45.57, which supports the explanation that low-rank experts lack expressive power at each position.

The decisive experiment was on ImageNet. Starting from ESANet's official pretrained classifier and continuing training for 20 epochs, Confork with rank 64 and 1/4 routing added about 53% more parameters and reached a top-1 accuracy of 74.17%, against 74.13% for the plain network trained in the same way. The difference of 0.04 percentage points is below the registered threshold of 0.3, and following the registered rule, the line of per-pixel routing with \(K=1\) stopped here.

We then trained from scratch on ImageNet for 30 epochs to test what happens as the number of experts E grows from 4 to 128. The experiment involves 64 spatial convolutions of the network, and the rank of each expert is 1/8 of the number of output channels. The table below gives the validation top-1 accuracy (%). "Added" keeps the original convolution and adds experts to it, "replaced" replaces the original convolution with experts, and 1/E and 2/E are routing configurations in the notation defined above.

| Experts E | Added, 1/E | Replaced, 1/E | Replaced, 2/E |
|---|---|---|---|
| Plain network | 72.45 | — | — |
| 4 | 71.59 | 43.86 | 45.00 |
| 8 | 72.12 | 41.05 | 44.87 |
| 16 | 72.24 | 39.46 | 43.19 |
| 32 | 72.67 | 35.29 | 40.39 |
| 64 | 72.24 | 32.93 | 37.55 |
| 128 | 72.10 | 29.56 | 34.84 |

With the original convolution kept, the results with added experts fluctuate around the plain network and do not improve as experts are added. With the original convolution replaced, accuracy falls monotonically as the number of experts grows. 2/E is better than 1/E at every expert count, but declines in the same way. The routing statistics show that the more experts there are, the more uneven the distribution of selections across experts becomes: the imbalance measured with Jain's fairness index rises from nearly 0 at E=4 to about 16% at E=128, and some layers concentrate almost entirely on a single expert.

Under these training settings, low-rank convolutional experts routed per pixel brought no scaling gain, and more experts made the results worse.

With the original convolution kept, the gap in test mIoU between Confork and the plain network did not exceed the range of variation caused by randomness (the noise band, 0.6 percentage points). On NYUv2 after 500 epochs, the test mIoU of C4 was 0.11 percentage points below the plain network, and switching off the experts of any encoder stage or shuffling their routing changed the mIoU on the training and test sets by at most 0.06 percentage points. In another comparison trained for 150 epochs, the interventions were measured on a fixed set of 200 training images (the training subset). Shuffling the routing of 4 experts routed per position lowered the training-subset mIoU by 0.41 to 0.53 percentage points, short of the pre-registered threshold of 1 percentage point, so the hypothesis that the experts divide the work by position was rejected. What these experts contributed came mainly from the part they have in common, independent of the routing: switching off the 4 experts lowered the training-subset mIoU by 1.61 to 1.87 percentage points, while switching off a single low-rank branch shared by all positions, with a quarter of their parameters, lowered the training-subset mIoU by 6.41 percentage points and the test mIoU by 2.62. In the continued training on ImageNet, the routing probabilities were close to uniform, and switching off the experts lowered the validation top-1 accuracy from 74.17% to 74.12%. With the original convolution removed, the test mIoU of M4 trained for 500 epochs on NYUv2 was 3.63 percentage points below the plain network. Shuffling its routing lowered the training-subset mIoU by 1.40 percentage points and the test mIoU by only 0.11: the routing helped fit the training data but did little for the test results.

## Expert combinations across layers

The router training methods and the experimental analysis above all work layer by layer, looking at whether each layer's load is balanced and whether its experts are used. When a network has experts in many layers, an input passes through the experts selected in each layer in turn, and the combinations of these selections raise two further topics: parameter mismatch and cross-expert coupling. Parameter mismatch has been discussed in the literature; cross-expert coupling is a hypothesis of mine.

### Parameter mismatch

Two adjacent layers of the network each have a set of experts. The expert selected in the earlier layer determines the features that the later layer receives, and during training each expert of the later layer adapts only to the features produced by the experts that often come before it. If a pair of consecutive experts is rarely selected together during training, their parameters have not been trained together. When they are combined at inference, the later expert has to handle features it is not familiar with, and the result may be worse. I call this problem parameter mismatch. With \(E\) experts per layer there are \(E^2\) combinations between two adjacent layers, and the more experts there are, the less training data each combination receives.

[PathMoE](https://arxiv.org/abs/2603.18297) (2026) discusses this problem in language models from the perspective of the whole network. It calls the sequence of experts that a token selects across the layers an expert path. A network with \(L\) layers and \(E\) experts per layer has \(E^L\) possible paths, far more than the number of tokens in the training data, and most paths never occur in training. The authors regard this as a loss of statistical efficiency: the more spread out the paths are, the less training signal each path receives. They let several consecutive layers share one router, so that adjacent layers tend to select the same expert and the paths become more concentrated. On a model with 0.9B parameters, the mean accuracy on downstream tasks rose from 47.53% to 49.62%, and the perplexity fell from 12.91 to 12.29.

A related phenomenon appears in convolutional networks. When [PatchConvMoE](https://arxiv.org/abs/2604.13761) replaces several convolution layers with MoE layers, the results get clearly worse. ENet reaches an mIoU of 55.70 with one layer replaced and drops to 36.46 with two, against a baseline of 51.80; DeepLabv3+ reaches 77.61 with one layer replaced and 45.62 with three, against a baseline of 77.26. The authors attribute this to sparse routing making training results highly variable, so that several MoE layers make the network unstable. These experiments also change the positions of the replaced layers along with their number, and do not test parameter mismatch on its own.

Confork's choice to keep the original convolution \(W\) is related to this problem. Whichever expert the router selects at a position, \(W\) always takes part in the computation, so every combination of experts is only a low-rank correction on the same dense path, and the features that the next layer receives do not change completely when the previous layer switches experts. In the ImageNet expert-count experiment above, the results with the original convolution kept stayed close to the plain network, while with it replaced, accuracy fell monotonically as the number of experts grew, as parameter mismatch would predict. That experiment did not separate parameter mismatch from other factors, however: as the number of experts grows, each expert also receives less training data, and the load becomes more and more uneven.

### Cross-expert coupling

Cross-expert coupling is my hypothesis that after training, the selections of different layers may no longer be independent: inputs that pass through a particular expert in one layer always go to particular experts in the next, and the whole network ends up using only a few fixed paths of expert combinations. If so, the load statistics of every layer can show perfect balance while the network actually uses only a few combinations, and the capacity added by more experts goes unused.

Two analyses in Confork bear on this hypothesis. The degree of coupling is measured by the normalized mutual information (NMI) between the expert selections of two adjacent layers: 0 means that the two layers choose independently, and 1 means that the choice in one layer determines the choice in the other. The control shuffles the selections of each layer independently across the image positions, which keeps the share of each expert and destroys the correspondence between layers.

The first analysis was done in an early setting in which the original convolutions of the encoder were frozen and only their experts and the decoder were trained, for 15 epochs with 4 experts per layer. Over about 1.23 million positions in 64 test images, we recorded the sequence of experts that each position selects across the 12 layers of the first encoder stage, which gives a path. There are about 17 million (\(4^{12}\)) possible paths. The effective number of paths is defined as \(\exp(H)\), where \(H\) is the entropy of the path distribution; if all positions were spread evenly over \(n\) paths, the effective number of paths would be \(n\). With the learned routing, the effective number of paths was 4,659 in the RGB encoder and 378 in the depth encoder, against about 1.12 million for the shuffled control. The mean NMI between adjacent layers was 0.16, and close to 0 after shuffling. The routing of the shallow layers did concentrate on a few combinations. In this setting, however, the mIoU with shuffled routing was almost the same as with the learned routing (39.12 and 39.06), so these combinations had no effect on the result. Over the full network of 128 layers, the path of every position was different from all others, so no fixed path through the whole network formed; with so many layers relative to the number of positions, this test is weak.

The second analysis was done with the whole network trained, for 150 and 500 epochs with 4 experts per layer. Here the coupling between adjacent layers was much weaker. The median NMI was 0.01 to 0.03, 30 to 50 times the shuffled control but small in absolute terms. The coupling was strongest in the first stage right after the input, 0.12 to 0.33 in the depth encoder and 0.04 to 0.12 in the RGB encoder. The routing of these layers divides the image into regions by brightness or depth value, so adjacent layers rely on similar cues. The routing also never settled during training: in the 500-epoch run, the agreement between the routing at epoch 150 and the final routing was 0.25 to 0.35, close to chance, and still only 0.30 to 0.59 at epoch 300. At this data scale, the network formed no fixed paths of expert combinations.

Without the original convolution, the coupling became clearly stronger. In M4, which replaces the original convolutions with experts, the median NMI between adjacent layers in the decoder module at 1/8 resolution was 0.29, against only 0.013 in the same module of C4, which keeps the original convolution. This points in the same direction as the idea of parameter mismatch: without a shared dense path, the experts of the later layer depend more on what the earlier layer selected. But this comparison rests on single runs, and the routing of M4 also follows the semantic classes more strongly (class NMI 0.23, against 0.08 for C4). When both layers assign positions by class, the NMI rises as well, so this cannot yet be taken as evidence that the experts adapt to each other.

A similar phenomenon has been observed in language models. PathMoE analyzed models with independent routing in each layer and found that tokens concentrate on a very small fraction of all possible paths, with different paths handling different categories such as punctuation, person names and words about time; after the expert indices are aligned, about 62% of the tokens select corresponding experts in adjacent layers. The literature does not agree on whether such concentration is good or bad. PathMoE holds that concentration gives each path more training, and strengthens it further by sharing routers. [GMoE](https://aclanthology.org/2026.acl-long.2065/) (2026) calls a highly concentrated path distribution path collapse, which leaves most of the space of combinations unused, and designs its architecture to increase the diversity of paths. In Confork's convolutional networks, coupling was clear only in the shallow layers and had no measurable effect on the results. We did not go on to test whether the hypothesis holds with more data and longer training.

## Related work on convolutional MoE

While working on Confork, we surveyed the work that applies MoE to convolutional networks. It falls roughly into three groups: conditional convolutions, which generate coefficients per image and mix several kernels into one; sparse networks that enable part of the channels per image; and spatial MoE, which selects experts by spatial position or region. The table below lists the approach and results of several of them.

| Work | Approach | Results |
|---|---|---|
| [CondConv](https://arxiv.org/abs/1904.04971) (2019) | Generates a set of coefficients per image and mixes 8 full kernels into one | On ImageNet, +3.0 percentage points for MobileNetV2 and +0.9 for ResNet-50; ResNet needs extra regularization, such as randomly dropping experts, to curb overfitting |
| [Dynamic Convolution](https://arxiv.org/abs/1912.03458) (2020) | Same as CondConv, usually with 4 kernels per layer | As MobileNetV2 widens from 0.35× to 1×, the gain shrinks from 5.6 to 3.2 percentage points; no further gain beyond 4 kernels |
| [DeepMoE](https://arxiv.org/abs/1806.01531) (2018) | Doubles the channels and enables only part of them per image | On ImageNet, the error of ResNet-18, 34 and 50 drops by about 1 percentage point each; on CIFAR-100, better than an equally widened dense network |
| [Spatial MoE](https://arxiv.org/abs/2211.13491) (2022) | Selects experts by spatial position; the routing does not depend on the input content | Best results in weather prediction; on ImageNet, replacing all 3×3 convolutions of ResNet-50 raises the accuracy from 80.83% to 81.33%, below a Wide ResNet-50-2 with a comparable parameter count (81.76%) |
| [PatchConvMoE](https://arxiv.org/abs/2604.13761) (2026) | Splits the feature map into a 3×3 grid, selects experts per region, and replaces only one convolution in the decoder | Up to +3.9 mIoU on small networks, below the baseline in some settings; on ENet and ERFNet, the mIoU drops when going from 8 to 16 experts; less than 2% more computation, but 14% to 110% longer inference |

These works do report positive results, but all with clear limits. The gains of CondConv and Dynamic Convolution are concentrated on small networks such as MobileNet and shrink as the network grows, and the gain on ResNet-50 needs extra regularization. Dynamic Convolution stops improving beyond 4 kernels, which the authors attribute to the difficulty of optimizing the kernels and the attention together and to the network overfitting more easily. DeepMoE compares only with unwidened networks on ImageNet; its comparison with widened dense networks was done only on CIFAR-100, and the authors attribute that advantage to a regularization effect. Spatial MoE works well on data that depend strongly on geographic location, such as weather, but on natural images it falls behind simply widening the network. PatchConvMoE replaces only one convolution, its gains are inconsistent, and more experts did not give better results.

None of these works shows the scaling behavior seen in [Switch Transformer](https://arxiv.org/abs/2101.03961), where adding experts keeps improving the results while the computation per input stays the same. Among the works we checked, none combines content-based sparse routing per pixel with experts that have spatial kernels. Confork tested exactly this combination, and it brought no scaling gain either.

## Topics not covered

Two topics related to this article were not tested.

The first is the spatial scale of routing. My MRI reconstruction work during my master's routed per sample, sending a whole image to the same experts, while Confork routes per pixel, choosing experts for each position separately. Routing per patch, between these two scales, was not tested. [PatchConvMoE](https://arxiv.org/abs/2604.13761) studied this scale directly: it splits the feature map into a \(g \times g\) grid and chooses experts for each patch. On Cityscapes, routing per patch gave a higher mIoU than routing per image, which consistently stayed below the baseline; the best patch size varied with the architecture and the position of the MoE layer, and mostly corresponded to a 3×3 grid.

The second is the number of experts activated at each position, \(K\). The experiments on NYUv2 and all experiments that kept the original convolution used only \(K=1\); only the ImageNet experiments without the original convolution also tested \(K=2\), and 2/E was better than 1/E at every expert count. \(K=2\) with the original convolution kept, and \(K \ge 3\) in any setting, were not tested. For reference, the main configuration of PatchConvMoE is 2/8.

## Looking back

To return to the original question: in the challenge, resampling gave a positive result while sample-wise routed MoE did not. The explanation proposed earlier is that MoE allocates parameters, so the more experts there are, the less training data each expert receives, and the added capacity needs more training to be used. The structure of MoRE fits this explanation: its encoder is shared by all experts and trained on every sample, and only the decoder heads are allocated per sample.

Several of the Confork results point in the same direction. On ImageNet, when experts replaced the original convolutions, accuracy fell monotonically as the number of experts grew from 4 to 128. NYUv2 has only 795 training images, and in all our experiments the results barely changed when the experts in the encoder were switched off, so these experts went unused. Two adjacent layers have \(E^2\) combinations of experts, and the more experts there are, the less training data each combination receives. When the original convolution was kept and all experts shared the same dense path, the results stayed close to the plain network, but did not clearly exceed it either. None of these experiments isolated the single factor of training data being split among the experts, so this remains only an explanation.

After pushing MoE inside the convolutions, routing per position and adding experts, we obtained no scaling gain, and the convolutional MoE works I found showed no such gain either. Given these works and the results of Confork, I expect this line of work to stay on hold for a long time.
