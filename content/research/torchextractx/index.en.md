---
title: "TorchExtraContext"
date: 2026-05-19
aliases: ["/projects/torchextractx/"]
draft: false
description: "A utility for passing loss, metric, and log information out of deep networks."
summary: "A utility for passing loss, metric, and log information out of deep networks."
tags: ["PyTorch", "Mixture of Experts", "Deep Learning", "Tooling"]
categories: ["Deep Learning", "Tooling"]
ShowToc: true
TocOpen: false
hidemeta: false
comments: false
searchHidden: false
---

Last year, I worked on a Mixture of Experts (MoE) project. MoE models often need an additional load-balancing loss on top of the task loss. From a quick look at common PyTorch patterns, when people need to return multiple losses, they usually put them into a dict in `forward` and pass that dict outward layer by layer. That gets annoying very quickly.

```python
def block(x, losses):
	losses["aux_loss"] = x.abs().mean()
	return x, losses

def model(x):
	losses = {}
	x, losses = block1(x, losses)
	x, losses = block2(x, losses)
	return x, losses

x, losses = model(x)
total_loss = losses["task_loss"] + 0.1 * losses["aux_loss"]
```

If I kept using this dict-passing approach, I would have to modify every Module along the bottom-up path.

So I built `TorchExtraContext` for my own needs. The pipeline is roughly:

1. Create a Context object.
2. Choose a root Module and register the Context reference on each named Module.
3. Inside each Module's `forward`, call the API to register loss, metric, or log entries on the Context.
4. In the root Module or training loop, fetch all loss, metric, and log values from the root Module's Context.

The project is available on [GitHub](https://github.com/5o1/TorchExtraContext).

I do not currently need TorchScript support, and although I have not tested it, this tool probably does not support TorchScript.

## Update: adding the auxiliary loss during backward

Later I found a better approach: let the module compute the auxiliary loss itself and turn it into a gradient during the backward pass. The trick is a `torch.autograd.Function` whose forward returns the output unchanged and saves the auxiliary loss, and whose backward passes the output's gradient through and gives the auxiliary loss a gradient equal to its weight. The auxiliary loss then contributes its gradient as part of the main backward pass, and the training loop only calls `backward()` on the task loss, so there is no longer an interface for passing losses out to design.

```python
class AuxLossInjector(torch.autograd.Function):
    @staticmethod
    def forward(ctx, output, aux_loss, coef):
        ctx.save_for_backward(aux_loss)
        ctx.coef = coef
        return output

    @staticmethod
    def backward(ctx, grad_output):
        (aux_loss,) = ctx.saved_tensors
        # d(total_loss) / d(aux_loss) is just the coefficient
        return grad_output, torch.full_like(aux_loss, ctx.coef), None

class MoEBlock(nn.Module):
    def forward(self, x):
        out, aux_loss = self.moe(x)
        return AuxLossInjector.apply(out, aux_loss, 0.01)

loss = task_loss_fn(model(x), y)
loss.backward()  # the aux-loss gradient flows in automatically
```

This gives exactly the same gradients as computing `task_loss + 0.01 * aux_loss` in the training loop and calling `backward()` on it. Megatron-LM's MoE implementation follows the same idea in [`MoEAuxLossAutoScaler`](https://docs.nvidia.com/megatron-core/developer-guide/0.19.0/apidocs/core/core.transformer.moe.moe_utils.html).

The downside is that changing the loss hyperparameters becomes more cumbersome. The weight now lives inside the module, so adjusting it means reaching into the model; the coefficient of the weighted sum can no longer be changed in the training loop. If training uses mixed-precision loss scaling or gradient accumulation, the injected gradient also has to be multiplied by the same scale as the main loss.
