---
title: "TorchExtraContext"
date: 2026-05-19
aliases: ["/projects/torchextractx/"]
draft: false
description: "用来从深层网络传递loss/metric/log的工具。"
summary: "用来从深层网络传递loss/metric/log的工具。"
tags: ["PyTorch", "Mixture of Experts", "Deep Learning", "Tooling"]
categories: ["深度学习", "工具"]
ShowToc: true
TocOpen: false
hidemeta: false
comments: false
searchHidden: false
---

去年我做了一个 MoE (Mixture of Experts) 相关的工作。MoE 需要在任务损失之外，再引入负载均衡损失。我简单查了下，面对“返回多个损失”需求，PyTorch 里常见的做法是把损失放在 forward 的 dict 返回值中，再一层层向外传递。这非常麻烦！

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

如果继续沿用通过 dict 逐层传递方案，那么我需要沿 Bottom-up 路径修改所有的Modules！

所以我根据我的需求编写了`TorchExtraContext`。它的管线大致是这样的：

1. 创建一个Context对象。
2. 选择一个根Module，向每个named Module注册Context的引用。
3. 在Module的forward里，调用API向Context注册loss/metric/log。
4. 在根Module（training loop）里，从根Module的Context里获取所有的loss/metric/log。

该项目可以通过[GitHub Repo](https://github.com/5o1/TorchExtraContext)获取。

另外由于目前我还没有Torch Script的使用需求，虽然我还没测试过，不过这个工具大概率不支持Torch Script。

## 更新：在反向传播中加入辅助损失

后来我发现了一个更好的办法：让 Module 自己计算辅助损失，并在反向传播时把它直接处理成梯度。具体做法是写一个 `torch.autograd.Function`，前向时原样返回输出，同时把辅助损失保存下来；反向时除了把输出的梯度原样传回，再给辅助损失一个等于其权重系数的梯度。这样辅助损失会随着主损失的反向传播一起贡献梯度，训练循环只需要对任务损失调用 `backward()`，也就不用再考虑把损失传出来的接口该怎么设计了。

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
        # 总损失对辅助损失的梯度就是它的系数
        return grad_output, torch.full_like(aux_loss, ctx.coef), None

class MoEBlock(nn.Module):
    def forward(self, x):
        out, aux_loss = self.moe(x)
        return AuxLossInjector.apply(out, aux_loss, 0.01)

loss = task_loss_fn(model(x), y)
loss.backward()  # 辅助损失的梯度会自动加入
```

这与在训练循环中计算 `task_loss + 0.01 * aux_loss` 再反向传播得到的梯度完全相同。Megatron-LM 的 MoE 实现中也采用了同样的思路，见 [`MoEAuxLossAutoScaler`](https://docs.nvidia.com/megatron-core/developer-guide/0.19.0/apidocs/core/core.transformer.moe.moe_utils.html)。

缺点是修改损失的超参数会比较麻烦。权重系数写在了 Module 内部，调整它需要深入模型去改，没法再在训练循环里直接修改加权求和的系数；如果训练中使用了混合精度的 loss scaling 或者梯度累积，注入的梯度还要乘上和主损失相同的缩放倍数。
