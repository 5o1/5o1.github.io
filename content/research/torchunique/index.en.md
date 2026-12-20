---
title: "TorchUnique: Sharing Objects Across Distributed Processes"
date: 2025-07-27
aliases: ["/projects/torchunique/"]
draft: false
description: "A small tool I wrote while playing with distributed training in PyTorch: it turns an ordinary Python object into one shared by all processes, which can write to it at any time without synchronized calls."
summary: "A small tool I wrote while playing with distributed training in PyTorch: it turns an ordinary Python object into one shared by all processes, which can write to it at any time without synchronized calls."
tags: ["PyTorch", "Distributed Training"]
categories: ["Deep Learning", "Tooling"]
ShowToc: false
TocOpen: false
hidemeta: false
comments: false
searchHidden: false
---

[TorchUnique](https://github.com/5o1/TorchUnique) is a small tool I wrote in the summer of 2025 while playing with distributed training in PyTorch. It turns an ordinary Python object, such as a dict or a list, into an object shared by all processes: every process can write to it at any time, and every process can read what the others wrote. It was a toy for my own amusement and never made it into a real project.

## The problem

PyTorch's DistributedDataParallel (DDP) starts one process per GPU, and each process has a number called its rank. During validation or inference, the dataset is split among the processes and each one handles only part of it. I was working on MRI reconstruction at the time, with the data split among the processes by slice. To compute metrics per case or to save complete reconstructions, the results of all processes first had to be gathered in one place.

PyTorch's built-in [`all_gather_object`](https://docs.pytorch.org/docs/stable/distributed.html#torch.distributed.all_gather_object) can gather arbitrary Python objects, but it is a collective operation: every process has to call it, and in the same order. If the processes handle different numbers of batches, or only some of them enter the branch that calls it, the processes that arrive first wait until the call times out. Someone asked about [a similar problem](https://discuss.pytorch.org/t/gathering-dictionaries-of-distributeddataparallel/51381) on the PyTorch forum. I wanted a container that each process could write to on its own, without waiting for the others, with a single synchronization at the end when the results are read.

## Usage

A wrapped object is used the same way as the original. The example below is adapted from the one in the repository; it records the batches each process handled in a PyTorch Lightning prediction loop:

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

The writes in `predict_step` do not have to line up with the other processes, and each process may handle any number of batches. `barrier()` waits until every process reaches that point, and `to_here()` copies the object back to the current process, after which every process prints the same list. For example, with two processes where one writes once and the other three times, both end up reading the same four entries.

## Implementation

TorchUnique is built on PyTorch's [RPC framework](https://docs.pytorch.org/docs/stable/rpc.html). RPC (remote procedure call) lets one process call a function in another process; the framework also provides remote references (RRef), through which a process can point to an object that lives in another process.

The object itself lives only on rank 0. Every process executes the same line `Unique(dict())` and creates its own dict; rank 0 puts its copy into a buffer, and the other processes discard theirs and replace them with a remote reference to the copy on rank 0. To make sure all processes refer to the same object, the program hashes the object's type together with the function names in the innermost frames of the call stack into an ID. Since every process runs the same code, they all compute the same ID.

{{< figure src="cover.png" link="cover.png" caption="Every process executes the same line Unique(dict()). The dict itself lives only on rank 0; rank 1 and rank 2 hold remote references to it, and their append calls run on rank 0 through RPC." >}}

When another process accesses an attribute or calls a method, `Unique` forwards the operation to rank 0. The return value stays on rank 0, and the local process receives only a new remote reference, which is wrapped in `Unique` again. The list returned by `setdefault` is therefore still the list inside the dict on rank 0, and the following `append` modifies it directly. In the default synchronous mode, each remote operation returns only after rank 0 has responded, so every operation costs a round trip to rank 0, and the README advises against this mode in training code. With synchronization turned off, operations return as soon as they are sent, and `wait()` can be called when needed.

When `torchunique` is imported, it replaces `dist.init_process_group` and records the address and device ID that each process uses to set up the distributed environment. The first time a shared object is created, the program initializes RPC with the same address, so the user does not need to configure anything else. When the processes exit, the other ranks notify rank 0, which shuts down RPC on each of them in turn and then on itself.

The approach has some clear limits. Every read and write goes through rank 0, which handles the requests of all processes. Tensors inside the object have to be on the CPU, so gathering tensors on the GPU still requires collective operations such as `all_gather`. The program also only considers a single machine with multiple GPUs.
