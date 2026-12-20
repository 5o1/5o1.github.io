---
title: "TorchUnique：在分布式训练的各个进程之间共享对象"
date: 2025-07-27
aliases: ["/projects/torchunique/"]
draft: false
description: "玩 PyTorch 分布式训练时写的小工具：把普通的 Python 对象变成各个进程共享的对象，各进程可以随时写入，不需要同步调用。"
summary: "玩 PyTorch 分布式训练时写的小工具：把普通的 Python 对象变成各个进程共享的对象，各进程可以随时写入，不需要同步调用。"
tags: ["PyTorch", "Distributed Training"]
categories: ["深度学习", "工具"]
ShowToc: false
TocOpen: false
hidemeta: false
comments: false
searchHidden: false
---

[TorchUnique](https://github.com/5o1/TorchUnique) 是我 2025 年夏天玩 PyTorch 分布式训练时写的一个小工具。它把一个普通的 Python 对象（例如字典或列表）变成所有进程共享的对象，每个进程都可以随时往里写入，写入的内容在每个进程上都能读到。它只是自己玩的玩具，最后没有用在正式的项目里。

## 想解决的问题

PyTorch 的分布式数据并行（DDP）为每张 GPU 启动一个进程，每个进程有一个编号，称为 rank。验证或推理时，数据集被分给各个进程，每个进程只处理其中一部分。我当时在做 MRI 重建，数据按切片分给各个进程，要按病例计算指标或者保存完整的重建结果，就得先把各个进程的结果汇总起来。

PyTorch 自带的 [`all_gather_object`](https://docs.pytorch.org/docs/stable/distributed.html#torch.distributed.all_gather_object) 可以汇总任意 Python 对象，但它属于集合通信：所有进程都必须调用它，而且调用的顺序要一致。如果各进程处理的批次数不同，或者只有一部分进程走进了调用它的分支，先到达的进程会一直等待，直到超时。PyTorch 论坛上也有人[问过类似的问题](https://discuss.pytorch.org/t/gathering-dictionaries-of-distributeddataparallel/51381)。我想要一个各进程可以各自写入、不需要互相等待的容器，只在最后读取结果时同步一次。

## 用法

包装以后，对象的用法和原来一样。下面的例子改编自仓库里的示例，它在 PyTorch Lightning 的推理循环里记录每个进程处理过的批次：

```python
import pytorch_lightning as pl
import torchunique
from torch import distributed as dist

class Module(pl.LightningModule):
    def __init__(self):
        super().__init__()
        self.cache = torchunique.Unique(dict())

    def predict_step(self, batch, batch_idx):
        self.cache.setdefault("fname", []).append(f"rank{dist.get_rank()} batch{batch_idx:02}")

    def on_predict_epoch_end(self):
        self.cache.barrier()
        print(sorted(self.cache.to_here()["fname"]))
```

`predict_step` 里的写入不需要和其他进程对齐，每个进程处理多少个批次都可以。`barrier()` 等所有进程都走到这里，`to_here()` 把对象复制回当前进程，之后每个进程打印出的列表都相同。例如两个进程中一个写入一次、另一个写入三次，最后两个进程读到的都是同样的四条记录。

## 实现

TorchUnique 基于 PyTorch 的 [RPC 框架](https://docs.pytorch.org/docs/stable/rpc.html)。RPC（远程过程调用）让一个进程调用另一个进程里的函数；这个框架还提供远程引用（RRef），一个进程可以通过它指向另一个进程里的对象。

对象本身只保存在 rank 0。每个进程都会执行同一行 `Unique(dict())`，各自创建一个字典；rank 0 把自己的那份放进缓冲区，其他进程丢掉自己的那份，换成指向 rank 0 那份的远程引用。为了确认各进程说的是同一个对象，程序用对象的类型和调用栈上最近几层的函数名算出一个哈希作为编号。所有进程运行同一份代码，算出的编号也相同。

{{< figure src="cover.png" link="cover.png" caption="每个进程都执行同一行 Unique(dict())。字典本身只保存在 rank 0，rank 1 和 rank 2 持有指向它的远程引用，它们的 append 通过 RPC 在 rank 0 上执行。" >}}

其他进程访问属性或调用方法时，`Unique` 把这个操作转发到 rank 0 执行。返回值留在 rank 0，本地只拿到一个新的远程引用，再包装成 `Unique`。因此 `setdefault` 返回的列表仍是 rank 0 字典里的那个列表，接下来的 `append` 直接修改它。在默认的同步模式下，每个远程操作都要等 rank 0 回应后才返回，每个操作都要和 rank 0 往返一次，README 里也提醒训练代码尽量不要用这个模式。关闭同步以后，操作发出后立即返回，需要时再调用 `wait()` 等待。

导入 `torchunique` 时，它会替换 `dist.init_process_group`，记下每个进程初始化分布式环境时使用的地址和设备编号。第一次创建共享对象时，程序用同一个地址初始化 RPC，使用者不需要另外配置。进程退出时，其他进程通知 rank 0，由 rank 0 逐个关闭各进程的 RPC，最后关闭自己。

这套做法有几处明显的限制。所有读写都要经过 rank 0，由它处理全部进程的请求。对象里的张量必须放在 CPU 上，汇总 GPU 上的张量仍然要用 `all_gather` 这类集合通信。程序也只考虑了单机多卡的情况。
