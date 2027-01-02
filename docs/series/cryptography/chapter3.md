---
title: "Chapter 3: Private-Key Encryption"
status: done
order: 3
tags: [密码学, 计算安全, EAV 安全, CPA 安全]
sidebar: true
collapsed: false
---

# Chapter 3: 私钥加密

上一讲中提到，完善保密加密方案虽然在理论上是可行的，但是其要求的条件非常严苛，实际应用也存在诸多问题. 为了解决这些问题，我们可以对条件进行放宽，允许加密方案在某些情况下可能会泄露部分信息，但是这种泄露必须是可控的，这就是本讲要提到的也是现代密码学非常重要的概念：**计算安全(Computational Security)**{.marker}.

## 计算安全

首先需要介绍**信息论安全(Information-Theoretic Security)**{.marker}的概念：如果一个加密方案是信息论安全的，那么无论攻击者拥有多少计算资源，都无法从密文中获得关于明文的任何信息. 这在数学上的表述实际上就是完善保密的定义，其核心思想就是“一个加密方案的安全性仅依赖于概率论和信息论，而不依赖于攻击者的计算能力”.

在此基础上可以解释何为计算安全. 我们将刚刚提到的“可控泄漏”形式化，具体来说，我们对信息论安全的定义进行调整，引入两个放宽条件：

- **限制算力**：安全性仅针对在“可行时间”内运行的有效攻击者（即如果我们能使攻破加密方案需要的资源大于任何攻击者能够在合理时间内使用的资源，那么我们就认为这个加密方案是安全的）.
- **允许微小失败概率**：攻击者可能有极小的概率破解系统，但这个概率必须是可忽略的.

尽管如此，这样的定义还是不够精确，我们需要用数学的语言准确描述如何通过上述放宽条件来定义计算安全. 书中给出了两种定义方式：**确定方法(Concrete Approach)** 和 **渐近方法(Asymptotic Approach)**.

### 确定方法

确定方法就是显式指定攻击者的资源限制和允许的失败概率. 可以以如下的格式来定义计算安全：

::: thm Computational Security (Concrete Approach)
一个方案 $\Pi$ 是 $(t, \varepsilon)$-安全的，如果对于任何在时间 $t$ 内运行的攻击者，其成功攻破 $\Pi$ 的概率不超过 $\varepsilon$.
:::

但是精准并且确定的安全保证一般是难以给出的，比如声称一个方案没有攻击者能在 5 年内以大于 $\varepsilon$ 的概率破解它，但是它会引出一些问题：我们如何确定攻击者能使用什么样的算力？是否考虑到了未来技术的发展？该估计是假设使用"现成的"算法，还是针对攻击优化的专用硬件？总而言之，这些问题使得确定方法在实际应用中存在困难，更常使用的是渐近方法.

### 渐进方法

渐近方法则是通过引入一个安全参数 $n$ 来定义计算安全. 我们要求：

- 诚实方(Honest Parties，即遵守协议的参与者)与攻击者都必须在多项式时间内运行，即存在多项式 $p(x)$ 使得运行时间不超过 $p(n)$，且攻击者算法可以是随机化的，这样的算法被称为是**概率多项式(Probabilistic Polynomial-Time, PPT)**{.marker}的.
- 攻击者获胜的概率必须是 $n$ 的**可忽略(negligible)**{.marker}函数，记为 $\text{negl}(n)$，定义为对于任何多项式 $p(x)$，存在一个整数 $N$ 使得对于所有的 $n > N$，攻击者获胜的概率小于 $1/p(n)$.

::: info collapse 这样要求的好处
- 根据 [Church-Turing Thesis](https://en.wikipedia.org/wiki/Church%E2%80%93Turing_thesis)，任何合理的计算模型都可以被图灵机模拟，因此将计算时间限制在多项式范围内可以让我们无需考虑攻击者使用的具体计算模型，并且如果我们的分析表明某个算法可以在多项式时间内运行，那么该算法的任何合理实现都将在多项式时间内运行.
- 多项式时间算法满足理想的封闭性，即多项式时间算法的组合仍然是多项式时间算法，这使得我们在分析复杂协议时可以将其分解为多个子协议进行分析，而不必担心组合后的算法是否仍然在多项式时间内运行.
- 可忽略函数的定义使得任意多项式函数乘以一个可忽略函数仍然是可忽略的，因此如果一个多项式时间算法对某个子程序进行多项式次数的调用，而该子程序每次调用失败的概率都可忽略不计，那么对该子程序的任何一次调用失败的概率仍然是可忽略的，这使得我们在分析复杂协议时可以将其分解为多个子协议进行分析，而不必担心组合后的失败概率是否仍然是可忽略的.
:::

整理起来就是：

::: thm Computational Security (Asymptotic Approach)
一个方案 $\Pi$ 是安全的，如果对于任何 PPT 攻击者而言，攻击成功的概率是可忽略的，即对于任何多项式 $p(x)$，存在一个整数 $N$ 使得对于所有的 $n > N$，攻击者获胜的概率小于 $1/p(n)$.
:::

渐进方法的好处是它允许诚实方通过调整安全参数 $n$ 来将方案的安全性调整至一个合适的水平：一方面增加 $n$ 可以降低攻破概率，另一方面增加安全参数也会增加运行方案所需的时间以及密钥的长度，因此诚实方可以设置相对小的安全参数，以防御他们所关心的攻击类别同时保证性能.

::: example 一个使用渐进方法定义安全性的例子
考虑一个加密方案 $\Pi$，其安全参数为 $n$，诚实方运行时间为 $10^6 \cdot n^2$ 轮，而攻击者运行时间为 $10^8 \cdot n^4$ 轮时可以以概率 $2^{-n/2}$ 破解方案. 

如果所有参与方使用 2GHz 的电脑参与运算，诚实方设置 $n=80$，则诚实方的运行时间约为 $10^6 \cdot 80^2 = 6.4 \times 10^9$ 轮，即 $3.2$ 秒，而攻击者的运行时间约为 $10^8 \cdot 80^4 = 4.096 \times 10^{15}$ 轮，即 $2.048 \times 10^6$ 秒，约为 23.7 天，成功攻破的概率为 $2^{-40}$.

现在所有参与方将设备升级成 8GHz 的电脑，诚实方设置 $n=160$，则诚实方的运行时间约为 $10^6 \cdot 160^2 = 2.56 \times 10^{10}$ 轮，即 $3.2$ 秒，而攻击者的运行时间约为 $10^8 \cdot 160^4 = 6.5536 \times 10^{16}$ 轮，即 $8.192 \times 10^6$ 秒，约为 94.8 天，成功攻破的概率为 $2^{-80}$.

可以看到，使用渐进方法，在设备升级的情况下，诚实方可以通过增加安全参数来保持相同的运行时间，同时方案的安全性也能得到保证，甚至得到提升. 这也是渐进方法常用于实际应用的原因之一.

:::

当然不论是确定方法还是渐进方法，我们都没有涉及到两点：一是攻击者能采用什么样的攻击方式（即威胁模型），二是如何定义攻击者的成功（即安全保证）. 不过这和我们刚刚提到的讨论并不冲突，事实上直接将这些填入上述定义中就可以了，这也是后面会经常看到的安全定义的形式：

::: thm Computational Security (General Form)
一个方案 $\Pi$ 是安全的，如果对于任何 PPT 攻击者 $\mathcal{A}$，攻击者（以某种攻击方式）进行攻击，其成功攻破 $\Pi$（即满足某种安全保证）的概率是可忽略的，即对于任何多项式 $p(x)$，存在一个整数 $N$ 使得对于所有的 $n > N$，攻击者 $\mathcal{A}$ 成功攻破 $\Pi$ 的概率小于 $1/p(n)$.
:::

## 计算安全意义下加密的定义

回顾我们在第一章中对私钥加密方案的[简单定义](chapter1.md#raw-enc-def)，我们先对其重新进行严格地表述：

::: thm Definition 3.7: Private-Key Encryption Scheme {#enc-def}

一个私钥加密方案 $\Pi$ 包含三个（概率）多项式时间算法组成的元组 $(\text{Gen}, \text{Enc}, \text{Dec})$，其中：

- $\text{Gen}$：接收输入 $1^n$，输出一个密钥 $k$，记为 $k \leftarrow \text{Gen}(1^n)$.
- $\text{Enc}$：输入一个密钥 $k$ 和一个消息 $m \in \{0,1\}^*$，输出一个密文 $c$，记为 $c \leftarrow \text{Enc}_k(m)$.
- $\text{Dec}$：输入一个密钥 $k$ 和一个密文 $c$，输出一个消息 $m \in \{0,1\}^*$ 或者一个错误，正确解密的情况记为 $m := \text{Dec}_k(c)$，而生成出的错误记为 $\perp$.

同样的，我们要求对任意的 $n$，任意的 $k \leftarrow \text{Gen}(1^n)$，以及任意的 $m \in \{0,1\}^*$，都有 $\text{Dec}_k(\text{Enc}_k(m)) = m$.

:::

上述定义默认假设加密算法 $\text{Enc}$ 与解密算法 $\text{Dec}$ 不依赖之前的调用，因此称这样的加密方案是无状态的；对于有状态的加密方案我们后续会进行讨论，不加说明的情况下默认加密方案是无状态的.

### EAV-Security

我们之前提过，“安全”的要求是希望攻击者无法从密文中获得关于明文的部分信息，我们将其形式化为**语义安全(Semantic Security)**{.marker}，这也是我们提出的第一个计算意义下的安全定义，但在此之前我们先介绍一个更为基础的定义：**不可区分性(Indistinguishability)**{.marker}.

在引入计算安全的定义之后，我们将上一讲中提出的[完美不可区分性](chapter2.md#perfect-adversarial-indistinguishability)的定义进行调整（对抗不可区分性实验的定义也相应调整），引入安全参数，PPT 敌手和可忽略的失败概率，得到如下的定义：

::: thm Definition: Adversarial Indistinguishability Experiment $\text{PrivK}_{\mathcal{A}, \Pi}^\text{eav}(n)$

令 $\Pi = (\text{Gen}, \text{Enc}, \text{Dec})$ 是一个私钥加密方案，$\mathcal{A}$ 是一个 PPT 攻击者算法. 对抗不可区分性实验 $\text{PrivK}_{\mathcal{A}, \Pi}^\text{eav}(n)$ 定义如下：

1. 准备阶段：攻击者 $\mathcal{A}(1^n)$ 选择两个长度相同但内容不同的明文 $m_0, m_1$，并将它们提交给实验者.
2. 挑战阶段：实验者随机选择一个比特 $b \in \{0, 1\}$，并使用密钥生成算法 $\text{Gen}(1^n)$ 生成一个密钥 $k$. 然后，实验者计算挑战密文 $c \leftarrow \text{Enc}_k(m_b)$ 并将其发给 $\mathcal{A}$.
3. 猜测阶段：攻击者 $\mathcal{A}$ 接收到密文 $c$ 后，输出一个猜测 $b' \in \{0, 1\}$，试图猜测 $b$ 的值.
4. 判定阶段：如果 $b' = b$，则称攻击者则成功区分了两个明文，实验返回 1，否则返回 0.

:::

回顾我们基于对抗不可区分性实验推导出完善保密的过程，引入安全参数的对抗不可区分性实验同样可以推导出一个安全的定义. 形式化的安全定义需要安全保证与威胁模型，这些则蕴含在实验的定义中，或者需要我们添加新的限定：

- 安全保证：如果攻击者赢得 game 的概率满足某个条件，则视为构成了成功攻击；结合我们前面对计算安全的讨论，应该是超过了 $\dfrac{1}{2}+\text{negl}(n)$.
- 威胁模型：攻击者在实验中只能监听到一个密文，并且没有进一步交互；同时，攻击者算法应该是概率多项式时间的.

因为在实验中有一位**窃听者(eavesdropper)**，因此我们称这样的安全为 EAV-Secure，意译为 **“窃听者存在下的安全”**.

::: thm Definition 3.8: EAV-Security

对于一个私钥加密方案 $\Pi$，若对所有概率多项式时间攻击者 $\mathcal{A}$，存在可忽略函数 $\text{negl}(n)$ 使得对 $\forall\, n$，
$$\Pr[\text{PrivK}_{\mathcal{A}, \Pi}^\text{eav}(n) = 1] \leqslant \dfrac{1}{2} + \text{negl}(n), $$
则称该加密方案是 EAV-Secure 的.

:::

有时我们会使用另外一个等价的定义，注意到若攻击者不论观察到哪个明文的密文，其表现都几乎一样，那样的话方案在计算安全的意义下就是安全的，因此我们可以将上述定义中的攻击者成功区分两个明文的概率与攻击者成功区分 $b=0$ 和 $b=1$ 的概率进行比较，得到如下的定义：

::: thm Definition 3.9: EAV-Security (Equivalent Form)
我们记 $\text{out}_\mathcal{A}(\text{PrivK}_{\mathcal{A}, \Pi}^\text{eav}(n, b))$ 为攻击者 $\mathcal{A}$ 在对抗不可区分性实验中的输出，其中 $b$ 是实验者在挑战阶段随机选择的比特. 则对于一个加密方案 $\Pi$，若对所有概率多项式时间攻击者 $\mathcal{A}$，存在可忽略函数 $\text{negl}(n)$ 使得对 $\forall\, n$，
$$\left| \Pr[\text{out}_\mathcal{A}(\text{PrivK}_{\mathcal{A}, \Pi}^\text{eav}(n, 0)) = 1] - \Pr[\text{out}_\mathcal{A}(\text{PrivK}_{\mathcal{A}, \Pi}^\text{eav}(n, 1)) = 1] \right| \leqslant \text{negl}(n), $$
则称该加密方案是 EAV-Secure 的.

:::

### Semantic Security

> 这里的大量证明可以跳过，<s>说实话没什么用</s>.

虽然 EAV 安全在数学上非常简洁，但它并没有直接回答我们最关心的问题：加密方案是否真的保护了明文的所有信息？<strong>语义安全</strong>的形式化定义正是为了捕捉这种直观想法：无论攻击者拥有什么样的先前知识，观察到密文都不会让他获得关于明文的任何额外“信息”（哪怕是一个比特的信息）.

在给出语义安全的完整定义之前，先来看一个稍弱但非常直观的结论：如果一个方案是 EAV 安全的，那么攻击者就无法以显著优于 $\dfrac{1}{2}$ 的概率猜中明文的任何一个特定位.

::: thm Theorem 3.10: What EAV-Security Implies
设 $\Pi=(\text{Enc}, \text{Dec})$ 是一个消息固定长度为 $\ell$ 的私钥加密方案（$\text{Gen}$ 被省略时表明密钥是一个随机的 $n$ 位字符串），如果 $\Pi$ 是 EAV-Secure 的，那么对于任意的 PPT 攻击者 $\mathcal{A}$ 和任意的 $i \in \{1, 2, \ldots, \ell\}$，存在一个可忽略函数 $\text{negl}(n)$ 使得对 $\forall\, n$，
$$\Pr_{k \leftarrow \{0, 1\}^n, m \leftarrow \{0, 1\}^\ell}[\mathcal{A}(1^n, \text{Enc}_k(m)) = m_i] \leqslant \dfrac{1}{2} + \text{negl}(n), $$
其中 $m_i$ 表示明文 $m$ 的第 $i$ 位.
:::

::: proof collapse 定理之证明
我们在这里介绍一种证明方法：**归约证明(Proof of Reduction)**{.marker}. 归约证明的核心思想是通过构造另一个攻击者算法 $\mathcal{B}$，将攻击者 $\mathcal{A}$ 的成功攻击转化为 $\mathcal{B}$ 的成功攻击，而后者是不符合我们的假设的，从而得出结论. 详见[后续讨论](#归约证明).

在这里定义 $\mathcal{A}$ 的成功攻击为 $\mathcal{A}$ 能以显著优于 $\dfrac{1}{2}$ 的概率猜中明文的第 $i$ 位，如果我们能构造一个攻击者 $\mathcal{A}'$，使得 $\mathcal{A}'$ 的成功攻击意味着 $\Pi$ 的 EAV 安全性被破坏，且 $\mathcal{A}$ 的成功攻击能够转化为 $\mathcal{A}'$ 的成功攻击，那么我们就完成了证明.

我们记 $I_0 \subset \{0, 1\}^\ell$ 为所有明文 $m$ 满足 $m_i = 0$ 的集合，$I_1 \subset \{0, 1\}^\ell$ 为所有明文 $m$ 满足 $m_i = 1$ 的集合. 构造攻击者 $\mathcal{A}'$ 如下：

1. $\mathcal{A}'$ 随机选择一个 $m_0 \in I_0$ 和一个 $m_1 \in I_1$，并将它们提交给 EAV 实验的准备阶段.
2. 在挑战阶段，$\mathcal{A}'$ 接收挑战密文 $c \leftarrow \text{Enc}_k(m_b)$ 后，将 $\mathcal{A}(1^n, c)$ 的输出作为 $\mathcal{A}'$ 的猜测比特 $b'$.

由于 $\mathcal{A}$ 是 PPT 的，故根据 $\mathcal{A}'$ 的构造可知 $\mathcal{A}'$ 也是 PPT 的，且

$$\begin{aligned}
&\quad\Pr[\text{PrivK}_{\mathcal{A}', \Pi}^\text{eav}(n) = 1] \\ &= \Pr_{k \leftarrow \{0, 1\}^n, b \leftarrow \{0, 1\}}[\mathcal{A}(1^n, \text{Enc}_k(m_b)) = b] \\
&= \dfrac{1}{2} \cdot \Pr_{k \leftarrow \{0, 1\}^n}[\mathcal{A}(1^n, \text{Enc}_k(m_0)) = 0] + \dfrac{1}{2} \cdot \Pr_{k \leftarrow \{0, 1\}^n}[\mathcal{A}(1^n, \text{Enc}_k(m_1)) = 1] \\
&= \dfrac{1}{2} \cdot \Pr_{k \leftarrow \{0, 1\}^n, m \leftarrow I_0}[\mathcal{A}(1^n, \text{Enc}_k(m)) = 0] + \dfrac{1}{2} \cdot \Pr_{k \leftarrow \{0, 1\}^n, m \leftarrow I_1}[\mathcal{A}(1^n, \text{Enc}_k(m)) = 1] \\
&= \Pr_{k \leftarrow \{0, 1\}^n, m \leftarrow \{0, 1\}^\ell}[\mathcal{A}(1^n, \text{Enc}_k(m)) = m_i] 
\end{aligned}$$

也就是说 $\mathcal{A}$ 攻击成功的概率和 $\mathcal{A}'$ 攻击成功的概率是相同的，因此如果 $\mathcal{A}$ 能以显著优于 $\dfrac{1}{2}$ 的概率猜中明文的第 $i$ 位，那么 $\mathcal{A}'$ 就能以显著优于 $\dfrac{1}{2}$ 的概率区分 $m_0$ 和 $m_1$，从而破坏 $\Pi$ 的 EAV 安全性. 因此 $\mathcal{A}$ 的成功攻击的概率必须不超过 $\dfrac{1}{2}+\text{negl}(n)$，这就完成了证明.

:::

利用类似的思路，我们可以得到一个更强的定理：

::: thm Theorem 3.11: What EAV-Security Implies (Stronger Version)
设 $\Pi=(\text{Enc}, \text{Dec})$ 是一个消息固定长度为 $\ell$ 的私钥加密方案，如果 $\Pi$ 是 EAV-Secure 的，那么对于任意的 PPT 攻击者 $\mathcal{A}$，存在 PPT 攻击者 $\mathcal{A}'$，使得对于 $\{0, 1\}^\ell$ 上的任意消息分布 $M$ 和任意的函数 $f:\{0, 1\}^\ell \to \{0, 1\}$，存在一个可忽略函数 $\text{negl}(n)$ 使得对 $\forall\, n$，
$$\left|\Pr_{k \leftarrow \{0, 1\}^n, m \leftarrow M}[\mathcal{A}(1^n, \text{Enc}_k(m)) = f(m)] - \Pr_{m \leftarrow M}[\mathcal{A}'(1^n) = f(m)]\right| \leqslant \text{negl}(n). $$
:::

::: proof collapse 定理之证明
要证明这个问题需要注意到 EAV 安全的意义：对于任意的消息分布 $M$，任何攻击者都无法以显著的概率区分 $\text{Enc}_k(m)$ 和 $\text{Enc}_k(m')$，其中 $m$ 和 $m'$ 是从 $M$ 中独立抽取的两个消息. 也就是说，攻击者根据 $\text{Enc}_k(m)$ 计算出 $f(m)$ 的概率和攻击者根据 $\text{Enc}_k(m')$ 计算出 $f(m)$ 的概率几乎相同. 特别的，我们取 $m'$ 为一个与 $m$ 无关的常量，比如 $1^\ell$，则可以说明攻击者根据 $\text{Enc}_k(m)$ 计算出 $f(m)$ 的概率和不依赖于 $m$ 的攻击者计算出 $f(m)$ 的概率几乎相同，从而完成证明.

根据上述表述我们构造攻击者 $\mathcal{A}'$ 如下：

1. $\mathcal{A}'$ 只接收一个输入 $1^n$，随机生成密钥 $k$，计算 $c \leftarrow \text{Enc}_k(1^\ell)$，并将 $c$ 作为输入提交给 $\mathcal{A}$.
2. $\mathcal{A}'$ 接收 $\mathcal{A}$ 的输出 $f' \in \{0, 1\}$ 后，将其作为 $\mathcal{A}'$ 的输出.

从而 $\mathcal{A}'$ 的成功攻击的概率为 
$$\Pr_{m \leftarrow M}[\mathcal{A}'(1^n) = f(m)] = \Pr_{k \leftarrow \{0, 1\}^n, m \leftarrow M}[\mathcal{A}(1^n, \text{Enc}_k(1^\ell)) = f(m)].$$

这样问题就转化为了：对于任意的 PPT 攻击者 $\mathcal{A}$，任意的消息分布 $M$ 和任意的函数 $f$，存在一个可忽略函数 $\text{negl}(n)$ 使得对 $\forall\, n$，

$$\left|\Pr_{k \leftarrow \{0, 1\}^n, m \leftarrow M}[\mathcal{A}(1^n, \text{Enc}_k(m)) = f(m)] - \Pr_{k \leftarrow \{0, 1\}^n, m \leftarrow M}[\mathcal{A}(1^n, \text{Enc}_k(1^\ell)) = f(m)]\right| \leqslant \text{negl}(n). $$

这就变成了我们一开始的表述，当然直接采用是不太严谨的，我们将其规范化，同样是采用归约证明的思路. 我们构造攻击者 $\mathcal{B}$ 如下：

1. $\mathcal{B}$ 设置两个明文 $m_0 = m$ 和 $m_1 = 1^\ell$，并将它们提交给 EAV 实验的准备阶段.
2. 在挑战阶段，$\mathcal{B}$ 接收挑战密文 $c \leftarrow \text{Enc}_k(m_b)$，将 $c$ 作为输入提交给 $\mathcal{A}$，接收 $\mathcal{A}$ 的输出 $f' \in \{0, 1\}$.
3. 若 $f' = f$，则 $\mathcal{B}$ 输出 $b' = 0$，否则输出 $b' = 1$.

由于 $\mathcal{A}$ 是 PPT 的，故根据 $\mathcal{B}$ 的构造可知 $\mathcal{B}$ 也是 PPT 的，且

- 若实验者选择 $b=0$，则 $\mathcal{B}$ 输出 $b' = 0$ 的概率为 $\mathcal{A}$ 根据 $\text{Enc}_k(m)$ 计算出 $f(m)$ 的概率，即 $\Pr_{k \leftarrow \{0, 1\}^n, m \leftarrow M}[\mathcal{A}(1^n, \text{Enc}_k(m)) = f(m)]$.
- 若实验者选择 $b=1$，则 $\mathcal{B}$ 输出 $b' = 0$ 的概率为 $\mathcal{A}$ 根据 $\text{Enc}_k(1^\ell)$ 计算出 $f(m)$ 的概率，即 $\Pr_{k \leftarrow \{0, 1\}^n, m \leftarrow M}[\mathcal{A}(1^n, \text{Enc}_k(1^\ell)) = f(m)]$.

根据 EAV 安全的等价定义可知
$$\left| \Pr[\text{out}_\mathcal{B}(\text{PrivK}_{\mathcal{B}, \Pi}^\text{eav}(n, 0)) = 0] - \Pr[\text{out}_\mathcal{B}(\text{PrivK}_{\mathcal{B}, \Pi}^\text{eav}(n, 1)) = 0] \right| \leqslant \text{negl}(n),$$

替换可得
$$\left|\Pr_{k \leftarrow \{0, 1\}^n, m \leftarrow M}[\mathcal{A}(1^n, \text{Enc}_k(m)) = f(m)] - \Pr_{k \leftarrow \{0, 1\}^n, m \leftarrow M}[\mathcal{A}(1^n, \text{Enc}_k(1^\ell)) = f(m)]\right| \leqslant \text{negl}(n), $$

这就完成了证明.

:::

语义安全比该定理考虑的还要全面，它假设攻击者可能对明文分布有一定的了解（通过多项式时间采样算法 $\text{Samp}$），并且已经掌握了一些关于明文的背景信息函数 $h(m)$，同时允许不同长度的消息.

::: thm Definition 3.12: Semantic Security
称一个私钥加密方案 $\Pi=(\text{Enc}, \text{Dec})$ 是语义安全的，如果对于任意的 PPT 攻击者 $\mathcal{A}$，存在 PPT 攻击者 $\mathcal{A}'$，使得对于任意的 PPT 采样算法 $\text{Samp}$ 和任意多项式时间可计算的函数 $f$ 和 $h$，存在一个可忽略函数 $\text{negl}(n)$ 使得对 $\forall\, n$，
$$\left|\Pr_{k \leftarrow \{0, 1\}^n, m \leftarrow \text{Samp}(1^n)}[\mathcal{A}(1^n, \text{Enc}_k(m), h(m)) = f(m)] - \Pr_{m \leftarrow \text{Samp}(1^n)}[\mathcal{A}'(1^n, |m|, h(m)) = f(m)]\right| \leqslant \text{negl}(n). $$
:::

有些令人惊讶的是，尽管语义安全的定义看起来比 EAV 安全复杂得多，但实际上它们是等价的：

::: thm Theorem 3.13: EAV-Security is equivalent to Semantic Security
一个私钥加密方案 $\Pi$ 是 EAV-Secure 的当且仅当 $\Pi$ 是语义安全的.
:::

::: proof collapse 定理之证明
必要性：实际上和定理 3.11 是一样的，只需要将多出来的条件补充到表达式中即可.

充分性：假设攻击者 $\mathcal{A}$ 参与了 EAV 实验 $\text{PrivK}_{\mathcal{A}, \Pi}^\text{eav}(n)$，选择了两个明文 $m_0$ 和 $m_1$，我们令采样算法 $\text{Samp}$ 接收输入 $1^n$ 等概率输出 $m_0$ 和 $m_1$，令函数 $f$ 输出 $b$ 当 $m=m_b$，令 $h(m)$ 为空函数，根据语义安全的定义，存在一个 PPT 攻击者 $\mathcal{A}'$，它不根据密文猜测 $f(m)$ 的概率与 $\mathcal{A}$ 根据密文猜测 $f(m)$ 的概率几乎相同，而由于 $m_0, m_1$ 等概率出现，且 $f(m_0) = 0$，$f(m_1) = 1$，因此猜对 $f(m)$ 的概率也就是猜对 $b$ 的概率（即区分 $m_0$ 和 $m_1$ 的概率），因此 
$$\Pr_{k \leftarrow \{0, 1\}^n, m \leftarrow \text{Samp}(1^n)}[\mathcal{A}(1^n, \text{Enc}_k(m), h(m)) = f(m)]$$ 
表示 $\mathcal{A}$ 在 EAV 实验中成功区分 $m_0$ 和 $m_1$ 的概率，而 
$$\Pr_{m \leftarrow \text{Samp}(1^n)}[\mathcal{A}'(1^n, |m|, h(m)) = f(m)]$$
表示 $\mathcal{A}'$ 随机猜测 $b$ 的概率（为 $\dfrac{1}{2}$），根据语义安全的定义，二者的差距是可忽略的，因此 $\Pi$ 是 EAV-Secure 的. 充分性得证.
:::

这一定理意义重大，因为：

- 语义安全是我们想要的目标：在计算安全的意义下，它保证了绝对的隐私（除了长度外不泄露任何信息），并且它保证了即使攻击者已经知道明文的部分信息（比如知道这是一份工资单，或者知道明文的统计特征），看到密文后，攻击者也无法获得**任何额外的**信息.
- EAV 安全是我们使用的工具：它的定义非常简洁，且在证明中更容易使用（尤其是在归约证明中，通过上面的例子可以看出）.

因此我们可以通过证明 EAV 安全来证明语义安全，这也是后续章节中我们说明某个加密方案是安全的常用方法.

## 构造 EAV 安全的加密方案

由于 EAV 安全对完善保密进行了放宽，让敌手的运行效率降低到了多项式时间，因此在构造时我们也可以适当放宽要求，由此引出 **伪随机(pseudo-randomness)**{.marker} 的概念，以及 **伪随机生成器(Pseudorandom generators, PRGs)**{.marker}.

### 伪随机数生成器

一个伪随机生成器是一种高效的**确定性**算法，用于将短的均匀随机字符串转换为更长的、“看起来均匀”（即“伪随机”）的输出字符串。换句话说，伪随机生成器利用少量真正的随机性来生成大量伪随机性，这是对 PRG 的直观. 形式化的定义如下：

::: thm Definition 3.14 
令 $\ell(\cdot)$ 为多项式，$G$ 为确定多项式时间算法，该算法满足：对于任何输入 $s \in \{0,1\}^n$ ，算法 $G$ 输出一个长度为 $\ell(n)$ 的字符串。如果满足下面两个条件，则称 $G$ 是一个伪随机发生器：
    
1. （**扩展性**）对每个 $n$ 来说，满足 $\ell(n) > n$；
2. （**伪随机性**）对所有的概率多项式时间的区分器 $D$ 来说，存在一个可忽略函数 $\text{negl}$ ，满足 

$$ \left|\Pr[D(G(s)) = 1] - \Pr[D(r) = 1]\right| \leqslant \text{negl}(n) $$

其中 $r$ 是从 $\{0,1\}^{\ell(n)}$ 中均匀随机选择的，种子 $s$ 是从 $\{0,1\}^n$ 中均匀随机选择的，函数 $\ell(\cdot)$ 被称为 $G$ 的扩展系数.
:::

在后面的例子中，也会给出 PRG 的具体例子.

### 归约证明

在前面我们已经简单介绍过了归约证明的核心思想，具体来说，归约证明通过如下步骤进行：

- 指定 $\text{PPT}$ 敌手 $\mathcal{A}$ 攻击 $\Pi$，将敌手的成功概率表示为 $\varepsilon(n)$；
- 构造一个叫做**规约**的有效算法 $\mathcal{A}'$，该算法将敌手 $\mathcal{A}$ 作为子程序来使用，试图解决难题 $X$. 这里很重要的一点是，$\mathcal{A}'$ 对 $\mathcal{A}$ 是如何工作的一无所知（即将 $\mathcal{A}$ 视为黑盒调用），$\mathcal{A}'$ 知道的唯一的事情就是 $\mathcal{A}$ 想要攻击 $\Pi$. 然后指定难题 $X$ 的某个输入实例 $x$，算法 $\mathcal{A}'$ 将会对 $\mathcal{A}$ 模拟出一个 $\Pi$ 的实例，满足：
   - 就 $\mathcal{A}$ 而言，它和 $\Pi$ 交互. 更正式地说，当 $\mathcal{A}$ 作为子程序被 $\mathcal{A}'$ 运行时，$\mathcal{A}$ 的分布应该和当 $\mathcal{A}$ 自身和 $\Pi$ 交互时的分布是相同的（或至少是很接近的）；
   - 如果 $\mathcal{A}$ 成功攻破了由 $\mathcal{A}'$ 模拟的 $\Pi$ 的实例，则 $\mathcal{A}'$ 解决给出的难题实例 $x$ 成功的概率至少为多项式的倒数，即 $1/p(n)$.
- 总起来考虑，如果 $\varepsilon(n)$ 不是可忽略的，则 $\mathcal{A}'$ 解决难题 $X$ 的概率为不可忽略的概率 $\varepsilon(n)/p(n)$. 如果 $\mathcal{A}$ 是有效的，则存在有效的算法 $\mathcal{A}'$ 以不可忽略的概率解决 $X$，与原假设矛盾；
- 因而结论是，给定一个关于 $X$ 的假设，不存在有效的敌手 $\mathcal{A}$ 能够以不可忽略的概率成功攻破 $\Pi$，换句话说，$\Pi$ 是计算上安全的.

::: note 总结
如果存在攻击者 $\mathcal{A}$ 成功攻破了 $\Pi$，那么可以构造攻击者 $\mathcal{A}'$，它以 $\mathcal{A}$ 为子程序，解决某个假设上困难的问题（或者已被证明是安全的协议）$X$，而这与假设矛盾，从而用反证法说明安全性.
:::

### 一个使用 PRG 的实例

假设我们现在已经有了伪随机生成器 $G$，一个容易想到的例子是：我们将一次性密码本中的密钥 $k$ 从均匀随机字符串改为由 $G$ 生成的伪随机字符串进行加密，然后发送方和接收方事先约定好 $G$ 并在需要时安全通信确定种子 $s$，这样两边就都能生成密钥 $k$，且对窃听者保密，因为在种子未知的情况下 $G$ 生成的结果和均匀随机字符串计算不可区分. 具体来说：

::: thm Construction 3.17: OTP using PRG
令 $G$ 是一个带扩展因子 $\ell(n)$ 的伪随机发生器。定义一个消息长度为 $\ell(n)$ 的对称密钥加密方案如下：
- $\text{Gen}$：输入 $1^n$，输出密钥 $k \leftarrow \{0,1\}^n$.
- $\text{Enc}$：输入密钥 $k \in \{0,1\}^n$ 和消息 $m \in \{0,1\}^{\ell(n)}$，输出密文 $c:=G(k)\oplus m$.
- $\text{Dec}$：输入密钥 $k \in \{0,1\}^n$ 和密文 $c \in \{0,1\}^{\ell(n)}$，输出明文 $m:=G(k)\oplus c$.
:::

::: thm Theorem 3.16: OTP using PRG is EAV-Secure
Construction 3.17 中定义的加密方案 $\Pi$ 是 EAV-Secure 的.
:::

::: proof collapse 定理之证明
我们使用归约证明，假设存在攻击者 $\mathcal{A}$ 可以攻破 $\Pi$，我们构造 PPT 区分器 $D$ 以 $\mathcal{A}$ 为子程序，尝试说明 $G$ 不是伪随机生成器，即对任意的可忽略函数 $\text{negl}$，存在无穷多个 $n$ 使得

$$ \left|\Pr_{s \leftarrow \{0,1\}^n}[D(G(s)) = 1] - \Pr_{r \leftarrow \{0,1\}^{\ell(n)}}[D(r) = 1]\right| > \text{negl}(n) $$

我们的构造如下：$D$ 在收到挑战字符串 $w$ 后，首先在对抗不可区分性实验中运行 $\mathcal{A}$ 得到两个消息 $m_0, m_1$，然后随机选择挑战比特 $b$，计算 $c:=w \oplus m_b$ 后交给 $\mathcal{A}$，并接收到 $b'$，若 $b'=b$ 则输出 $1$，否则输出 $0$. 

- 若 $w$ 为均匀随机字符串 $r \leftarrow \{0,1\}^{\ell(n)}$，此时在 $\mathcal{A}$ 看来其在对抗不可区分性实验中攻破的协议是 OTP，是信息论安全的，因此 $b'=b$ 的概率即为 $\mathcal{A}$ 在 $\text{PrivK}_{\mathcal{A}, \Pi_\text{OTP}}^\text{eav}(n)$ 中获胜的概率，为 $\dfrac{1}{2}$，即 $\displaystyle\Pr_{r \leftarrow \{0,1\}^{\ell(n)}}[D(r) = 1]=\dfrac{1}{2}$；
- 若 $w$ 为伪随机生成器的输出 $G(s)$，此时在 $\mathcal{A}$ 看来其在对抗不可区分性实验中攻破的协议是 $\Pi$，因此 $b'=b$ 的概率即为 $\mathcal{A}$ 在 $\text{PrivK}_{\mathcal{A}, \Pi}^\text{eav}(n)$ 中获胜的概率，由假设为 $\dfrac{1}{2}+\varepsilon(n)$，其中 $\varepsilon(\cdot)$ 是不可忽略量，即 $\displaystyle\Pr_{s \leftarrow \{0,1\}^n}[D(G(s)) = 1]=\dfrac{1}{2}+\varepsilon(n)$；
- 从而 $\displaystyle\left|\Pr_{s \leftarrow \{0,1\}^n}[D(G(s)) = 1] - \Pr_{r \leftarrow \{0,1\}^{\ell(n)}}[D(r) = 1]\right|=\varepsilon(n) > \text{negl}(n)$ 对任意的可忽略函数 $\text{negl}$，存在无穷多个 $n$ 成立，同时由 $\mathcal{A}$ 是 PPT 的不难得知 $D$ 也是 PPT 的，从而我们构造出了一个 PPT 区分器表明 $G$ 不是伪随机生成器，这与 $G$ 伪随机的前提矛盾，因此由归约法可知 $\Pi$ 是 EAV-Secure 的. 得证. 
:::

## 更强的安全概念

### 多消息加密

在实际应用中我们肯定希望加密方案能够加密多条消息，同时保持安全性，而之前讨论的加密方案以及对抗不可区分性实验都只考虑了单条消息收发，因此我们首先将其扩展到多消息上：

::: thm Definition: Multiple-message Eavesdropping Experiment $\text{PrivK}_{\mathcal{A}, \Pi}^\text{mult}(n)$

令 $\Pi = (\text{Gen}, \text{Enc}, \text{Dec})$ 是一个私钥加密方案，$\mathcal{A}$ 是一个 PPT 攻击者算法. 多消息对抗不可区分性实验 $\text{PrivK}_{\mathcal{A}, \Pi}^\text{eav}(n)$ 定义如下：

1. 准备阶段：攻击者 $\mathcal{A}(1^n)$ 选择两个长度相同但内容不同的明文数组 $\vec{M_0}=(m_{0,1},\ldots,m_{0,t}), \vec{M_1}=(m_{1,1},\ldots,m_{1,t})$，其中对任意的 $1 \leqslant i \leqslant t$，$|m_{0,i}|=|m_{1,i}|$，并将它们提交给实验者.
2. 挑战阶段：实验者随机选择一个比特 $b \in \{0, 1\}$，并使用密钥生成算法 $\text{Gen}(1^n)$ 生成一个密钥 $k$. 然后对任意的 $1 \leqslant i \leqslant t$，实验者计算 $c_i \leftarrow \text{Enc}_k(m_{b,i})$，随后将密文数组 $\vec{C}=(c_1,\ldots,c_t)$ 发给 $\mathcal{A}$.
3. 猜测阶段：攻击者 $\mathcal{A}$ 接收到密文数组后，输出一个猜测 $b' \in \{0, 1\}$，试图猜测 $b$ 的值.
4. 判定阶段：如果 $b' = b$，则称攻击者则成功区分了两个明文，实验返回 1，否则返回 0.

:::

::: thm Definition 3.18: Indistinguishable multiple encryptions with an eavesdropper

对于一个加密方案 $\Pi$，若对所有概率多项式时间攻击者 $\mathcal{A}$，存在可忽略函数 $\text{negl}(n)$ 使得对 $\forall\, n$，
$$\Pr[\text{PrivK}_{\mathcal{A}, \Pi}^\text{eav}(n) = 1] \leqslant \dfrac{1}{2} + \text{negl}(n), $$
则称该加密方案为窃听者存在下具备不可区分性的多消息加密.

:::

注意到对抗不可区分性实验是多消息对抗不可区分性实验的特例，因此 EAV-Secure 应该弱于我们新定义的安全概念，事实上确实如此，存在 EAV-Secure 的加密方案，其不满足窃听者存在下具备不可区分性的多消息加密.

> 不难证明，使用明文数组 $\vec{M_0}=(0^n, 0^n)$ 与 $\vec{M_1}=(0^n, 1^n)$ 可以说明使用伪随机生成器的 OTP 不满足窃听者存在下具备不可区分性的多消息加密，具体证明略.

实际上使用该数组还能证明一个更强的结论：只要加密方案满足 [Definition 3.7](#enc-def) 中的无状态性，那么只要加密方案使用了确定性的加密算法，那么就无法满足窃听者存在下具备不可区分性的多消息加密.

### 选择明文安全

回顾我们一开始在威胁模型中阐述的[选择明文攻击](chapter1.md#sec-def)，它允许攻击者任意选择明文并学习到相应的密文，基于此展开攻击. 我们将选择明文并学习密文的过程建模为**加密预言机(Encryption Oracle)** $\text{Enc}_k(\cdot)$，其中 $k$ 对攻击者 $\mathcal{A}$ 未知，$\mathcal{A}$ 以输入询问该预言机时得到输出 $c \leftarrow \text{Enc}_k(m)$. 当 $\text{Enc}$ 是随机算法时，预言机每次回答一个询问时都会保证新的随机性. 

基于此我们可以定义 CPA 不可区分性实验与 CPA 安全：

::: thm CPA Indistinguishability Experiment $\text{PrivK}_{\mathcal{A}, \Pi}^\text{cpa}(n)$

令 $\Pi = (\text{Gen}, \text{Enc}, \text{Dec})$ 是一个私钥加密方案，$\mathcal{A}$ 是一个 PPT 攻击者算法. CPA 不可区分性实验 $\text{PrivK}_{\mathcal{A}, \Pi}^\text{cpa}(n)$ 定义如下：

1. 准备阶段：实验者使用密钥生成算法 $\text{Gen}(1^n)$ 生成一个密钥 $k$，并填充参数到预言机 $\text{Enc}_k(\cdot)$，然后攻击者 $\mathcal{A}(1^n)$ 可持续访问 $\text{Enc}_k(\cdot)$，并选择两个长度相同但内容不同的明文 $m_0, m_1$，将它们提交给实验者.
2. 挑战阶段：实验者随机选择一个比特 $b \in \{0, 1\}$，然后计算挑战密文 $c \leftarrow \text{Enc}_k(m_b)$ 并将其发给 $\mathcal{A}$.
3. 猜测阶段：攻击者 $\mathcal{A}$ 接收到密文 $c$ 后可持续访问 $\text{Enc}_k(\cdot)$，并输出一个猜测 $b' \in \{0, 1\}$，试图猜测 $b$ 的值.
4. 判定阶段：如果 $b' = b$，则称攻击者则成功区分了两个明文，实验返回 1，否则返回 0.

:::

我们将 **CPA 下不可区分性(Indistinguishability under CPA)**{.marker} 简记为 **IND-CPA**{.marker}，并且将上述实验记为 **IND-CPA game**{.marker}. 在后续的章节中也会反复出现这一缩写.

::: thm Definition 3.21: CPA-Secure

对于一个加密方案 $\Pi$，若对所有概率多项式时间攻击者 $\mathcal{A}$，存在可忽略函数 $\text{negl}(n)$ 使得对 $\forall\, n$，
$$\Pr[\text{PrivK}_{\mathcal{A}, \Pi}^\text{cpa}(n) = 1] \leqslant \dfrac{1}{2} + \text{negl}(n), $$
则称该加密方案是在选择明文攻击下有不可区分性的加密，或者说是 CPA-Secure 的.

:::

同样的，对抗不可区分性实验是 IND-CPA game 的特例，EAV-Secure 也弱于 CPA-Secure，实际上 CPA-Secure 也是如今加密方案应满足的最低安全性概念. 同时 CPA-Secure 要求对于满足 [Definition 3.7](#enc-def) 的私钥加密方案，其加密算法必须是概率性的，任何确定加密方案都不能抵御选择明文攻击.

### 选择明文安全下的多消息加密

考虑将 CPA 安全的加密方案扩展到多消息加密的情境，可以像之前一样维护一个加密预言机加上两个明文列表，但是也可以采用下面的更简单的方式：注意到实验者需要提前选定一个随机比特，然后根据该比特选择两个明文列表中的一个全部加密并返回，那么我们实际上可以维护一个提前选好边进行加密并返回的预言机 $\text{LR}_{k,b}(\cdot,\cdot)$，攻击者 $\mathcal{A}$ 选择输入 $m_0,m_1$ 进行查询，预言机返回 $c \leftarrow \text{Enc}_k(m_b)$；特别的，$\text{LR}_{k,b}(m,m)$ 和 $\text{Enc}_k(m)$ 的行为同分布，因此可以用 $\text{LR}_{k,b}(\cdot,\cdot)$ 替代 $\text{Enc}_k(\cdot)$. 需要注意的是这里的 $b$ 是预填充好的参数，在查询的过程中保持不变且对 $\mathcal{A}$ 未知，因此 $\mathcal{A}$ 只需要查询该预言机即可. 我们将其形式化为下面的实验：

::: thm Definition: LR-Oracle Experiment $\text{PrivK}_{\mathcal{A}, \Pi}^\text{LR-cpa}(n)$

令 $\Pi = (\text{Gen}, \text{Enc}, \text{Dec})$ 是一个私钥加密方案，$\mathcal{A}$ 是一个 PPT 攻击者算法. LR 预言机实验 $\text{PrivK}_{\mathcal{A}, \Pi}^\text{LR-cpa}(n)$ 定义如下：

1. 准备阶段：实验者随机选择一个比特 $b \in \{0, 1\}$ 并使用密钥生成算法 $\text{Gen}(1^n)$ 生成一个密钥 $k$，填充参数到预言机 $\text{LR}_{k,b}(\cdot,\cdot)$. 
2. 挑战阶段：攻击者 $\mathcal{A}(1^n)$ 可持续访问 $\text{LR}_{k,b}(\cdot,\cdot)$，每次交互 $\mathcal{A}$ 可选择两个长度相同但内容不同的明文 $m_0, m_1$ 作为输入进行查询，得到输出 $c \leftarrow \text{Enc}_k(m_b)$.
3. 猜测阶段：攻击者输出一个猜测 $b' \in \{0, 1\}$，试图猜测 $b$ 的值.
4. 判定阶段：如果 $b' = b$，则称攻击者则成功区分了两个明文，实验返回 1，否则返回 0.

:::

::: thm Definition 3.22: CPA-Secure for multiple encryptions

对于一个加密方案 $\Pi$，若对所有概率多项式时间攻击者 $\mathcal{A}$，存在可忽略函数 $\text{negl}(n)$ 使得对 $\forall\, n$，
$$\Pr[\text{PrivK}_{\mathcal{A}, \Pi}^\text{LR-cpa}(n) = 1] \leqslant \dfrac{1}{2} + \text{negl}(n), $$
则称该加密方案为选择明文攻击下具备不可区分性的多消息加密，或者说在多消息加密下是 CPA-Secure 的.

:::

与 EAV-Secure 不同，单消息加密下的 CPA-Secure 等价于多消息加密下的 CPA-Secure：

::: thm Theorem 3.23: Single-message CPA implies Multi-message CPA
任何在选择明文攻击下安全（CPA-Secure）的私钥加密方案，在多消息加密下同样是 CPA-Secure 的.
:::

这一等价性带来了一个非常便利的推论：**定长消息加密可以无损地扩展到任意长度消息加密**. 具体而言，只要我们拥有一个能加密定长消息（例如 $1$ 比特）的 CPA 安全方案 $\Pi = (\text{Gen}, \text{Enc}, \text{Dec})$，就可以通过对任意长度消息 $m = m_1 \cdots m_\ell$ 逐比特（或逐块）独立调用 $\text{Enc}_k$ 来构造变长加密方案：
$$\text{Enc}'_k(m) = \big(\text{Enc}_k(m_1), \ldots, \text{Enc}_k(m_\ell)\big).$$
由 Theorem 3.23 可知 $\Pi'$ 依然是 CPA-Secure 的. 当然，这种朴素逐块独立加密会导致密文长度按常数倍膨胀，效率较低；我们会在下一节先解决定长 CPA 安全方案的构造，再在 [工作模式](#modes-of-operation) 一节讨论如何更高效地加密任意长度的消息.

## 构造 CPA 安全的加密方案

在构建能够抵御选择明文攻击的加密方案之前，我们首先介绍两个推广了伪随机生成器的重要概念：**伪随机函数(Pseudorandom Functions, PRFs)**{.marker} 与 **伪随机置换(Pseudorandom Permutations, PRPs)**{.marker}.

### 伪随机函数与伪随机置换

伪随机生成器关注的是“看起来均匀随机的字符串”，而伪随机函数关注的则是“看起来均匀随机的函数”. 具体来说，考虑一个带密钥的函数 $F: \{0,1\}^* \times \{0,1\}^* \to \{0,1\}^*$，若存在多项式时间算法能在给定 $k$ 和 $x$ 时计算出 $F(k, x)$，则称 $F$ 是高效的. 为了简化记号，除非特别说明，我们默认 $F$ 是保长的，即密钥长度 $\ell_\text{key}(n)$、输入长度 $\ell_\text{in}(n)$ 和输出长度 $\ell_\text{out}(n)$ 均取为安全参数 $n$. 固定密钥 $k \in \{0,1\}^n$ 后，我们就得到了一个单输入函数 $F_k: \{0,1\}^n \to \{0,1\}^n$，定义为 $F_k(x) := F(k, x)$，并记 $\text{Func}_n$ 为所有将 $\{0,1\}^n$ 映射到 $\{0,1\}^n$ 的函数集合. 

::: note 如何理解从 $\text{Func}_n$ 中均匀随机选取一个真随机函数 $f$

我们可以把任何有限域上的函数看作一张巨大的查找表(look-up table)：共有 $2^n$ 行（对应每个输入 $x \in \{0,1\}^n$），每行存储一个长度为 $n$ 的输出字符串 $f(x)$. 将整张表拼接起来就是一个长度为 $n \cdot 2^n$ 的比特串，因此
$$|\text{Func}_n| = 2^{n \cdot 2^n}.$$
从查找表的视角来看，均匀选取 $f \leftarrow \text{Func}_n$ 完全等价于：**对每个不同的输入 $x$，$f(x)$ 都是独立且均匀随机地从 $\{0,1\}^n$ 中选取的**（既可以想象为事先填满整张表，也可以想象为在首次查询某个新输入时“按需即时随机生成”并记录下来）.

:::

注意到真随机函数 $f$ 的完整描述长达 $n \cdot 2^n$ 比特（指数级大小），PPT 区分器甚至连读完输入的时间都不够，因此我们不能直接把函数描述作为输入交给区分器，而是赋予区分器对目标函数的预言机访问能力：区分器可以自适应地查询多项式个输入 $x$ 并观察输出 $\mathcal{O}(x)$，其中 $\mathcal{O}(\cdot)$ 要么是 $f$ 要么是 $F_k$. 由此我们可以给出伪随机函数的定义：

::: thm Definition 3.24: Pseudorandom Function {#prf-def}
设 $F: \{0,1\}^* \times \{0,1\}^* \to \{0,1\}^*$ 是一个高效的、保长的带密钥函数. 若对所有 PPT 区分器 $D$，都存在可忽略函数 $\text{negl}(n)$ 使得对 $\forall\, n$，
$$\left| \Pr_{k \leftarrow \{0,1\}^n}\left[D^{F_k(\cdot)}(1^n) = 1\right] - \Pr_{f \leftarrow \text{Func}_n}\left[D^{f(\cdot)}(1^n) = 1\right] \right| \leqslant \text{negl}(n),$$
则称 $F$ 是一个**伪随机函数(PRF)**.
:::

::: info collapse PRF 与 PRG 之间的关系
PRF 与 PRG 之间有着非常紧密的双向联系：
- **由 PRF 构造 PRG**：只要在一系列固定的不同输入上求值并拼接即可，例如定义 $G(s) := F_s(\langle 1 \rangle) \| F_s(\langle 2 \rangle) \| \cdots \| F_s(\langle \ell \rangle)$. 若将 $F_s$ 替换为真随机函数 $f$，输出就是真正的均匀随机串，由归约立即可证 $G$ 是安全的 PRG.
- **由 PRG 构造 PRF**：若 PRG $G$ 的扩展系数为 $\ell(n) = n \cdot 2^{t(n)}$，我们可以将 $G(k)$ 视作一张有 $2^{t(n)}$ 行、每行 $n$ 比特的查找表，并令 $F_k(i)$ 输出第 $i$ 行，但这仅在输入长度 $t(n) = O(\log n)$ 时才是多项式时间可计算的. 实际上可以从任意 PRG 构造出支持 $n$ 比特长输入的完整 PRF，具体的构造会在后续章节中讨论.
:::

接下来我们考虑双射（即置换）的情形. 记 $\text{Perm}_n \subset \text{Func}_n$ 为 $\{0,1\}^n$ 上所有双射（置换）构成的集合；从查找表的角度看，它的每两行输出都互不相同，因此 $|\text{Perm}_n| = (2^n)!$. 若带密钥函数 $F$ 满足 $\ell_\text{in} = \ell_\text{out}$（此时称 $\ell_\text{in}$ 为 $F$ 的**块长度(block length)**），且对任意密钥 $k$，$F_k$ 都是 $\{0,1\}^{\ell_\text{in}(n)}$ 上的双射，则称 $F$ 为带密钥的置换. 我们称带密钥置换 $F$ 是**高效的**，如果给定 $k, x$ 计算正向 $F_k(x)$ 以及给定 $k, y$ 计算逆向 $F_k^{-1}(y)$ 都存在多项式时间算法.

与 PRF 完全类似，如果任何 PPT 区分器 $D$ 都无法通过查询预言机区分 $F_k(\cdot)$（$k \leftarrow \{0,1\}^n$）与均匀随机置换 $f(\cdot) \leftarrow \text{Perm}_n$，我们就称 $F$ 是一个**伪随机置换(Pseudorandom Permutation, PRP)**. 事实上，当块长度足够大时，随机置换与随机函数在多项式次查询下本身就是计算不可区分的：

::: thm Proposition 3.26: PRP implies PRF {#prp-implies-prf}
设 $F$ 是一个伪随机置换，若其块长度满足 $\ell_\text{in}(n) \geqslant n$，则 $F$ 同时也是一个伪随机函数（证明见附录 [Proposition A.16](appendix.md#prp-implies-prf)）.
:::

如果在协议中诚实方还需要用到逆置换 $F_k^{-1}$（例如用分组密码解密时），攻击者就有可能间接接触到逆向求值行为，此时我们需要要求即便区分器同时拥有正向与逆向两个预言机，依然无法区分 $F_k$ 与真随机置换 $f$. 这样的伪随机置换被定义为强伪随机置换：

::: thm Definition 3.27: Strong Pseudorandom Permutation {#sprp-def}
设 $F: \{0,1\}^* \times \{0,1\}^* \to \{0,1\}^*$ 是一个高效的、保长的带密钥置换. 若对所有 PPT 区分器 $D$，都存在可忽略函数 $\text{negl}(n)$ 使得对 $\forall\, n$，
$$\left| \Pr_{k \leftarrow \{0,1\}^n}\left[D^{F_k(\cdot),\, F_k^{-1}(\cdot)}(1^n) = 1\right] - \Pr_{f \leftarrow \text{Perm}_n}\left[D^{f(\cdot),\, f^{-1}(\cdot)}(1^n) = 1\right] \right| \leqslant \text{negl}(n),$$
则称 $F$ 是一个**强伪随机置换(Strong PRP)**.
:::

### 基于伪随机函数构造 CPA 安全加密

现在我们利用 PRF 来构造定长消息的 CPA 安全加密方案. 需要注意的是，直接令 $\text{Enc}_k(m) = F_k(m)$（哪怕 $F$ 是强伪随机置换）是行不通的，因为它是确定性算法，对同一明文加密两次会产生相同密文，不可能达到 CPA 安全.

正确的思路是**随机化加密**{.marker}：每次加密时先均匀随机抽取一个新的随机数 $r \leftarrow \{0,1\}^n$，将 $F_k(r)$ 作为“一次性伪随机掩码”与明文 $m$ 异或，并把 $r$ 一并放入密文中发送给接收方以便解密：

<PrfEncDiagram />

::: thm Construction 3.28: CPA-Secure Encryption from any PRF {#prf-cpa-enc}
令 $F$ 是一个保长的伪随机函数，构造消息长度为 $n$ 的定长私钥加密方案 $\Pi = (\text{Gen}, \text{Enc}, \text{Dec})$ 如下：

- $\text{Gen}$：输入 $1^n$，均匀随机选择密钥 $k \leftarrow \{0,1\}^n$ 并输出.
- $\text{Enc}$：输入密钥 $k \in \{0,1\}^n$ 和消息 $m \in \{0,1\}^n$，均匀随机选择 $r \leftarrow \{0,1\}^n$，输出密文 $c := \langle r,\, F_k(r) \oplus m \rangle.$
- $\text{Dec}$：输入密钥 $k \in \{0,1\}^n$ 和密文 $c = \langle r, s \rangle$，输出明文 $m := F_k(r) \oplus s.$
:::

<!-- 注意到在这个方案中，固定密钥 $k$ 后，每条明文 $m$ 都对应着 $2^n$ 个不同的合法密文，且密文长度（$2n$）大于明文长度（$n$）——这也是任何无状态 CPA 安全加密方案必然具备的特征. -->

<span id="prf-template"></span>

在证明该方案的安全性之前，值得专门提炼一下**基于 PRF 的安全性证明通用模板**（这一模板在本章及后续两章中会反复使用）：
1. **理想化替换（计算归约步）**：构造一个假想的理想方案 $\widetilde{\Pi}$，将原方案 $\Pi$ 中的伪随机函数 $F_k$ 替换为真随机函数 $f \leftarrow \text{Func}_n$（虽然 $\widetilde{\Pi}$ 不是高效可实现的，但作为数学实验完全良定义）. 利用归约证明说明：任何 PPT 敌手在 $\Pi$ 与 $\widetilde{\Pi}$ 中的成功概率之差至多为 $\text{negl}(n)$（否则就能用该敌手构造出攻破 $F$ 的区分器 $D$）.
2. **纯概率分析（信息论步）**：在理想方案 $\widetilde{\Pi}$ 中分析敌手的成功概率. 此时不再涉及任何计算困难性假设，只需通过纯粹的概率分析（通常是分析随机数发生碰撞的坏事件概率）即可给出精确上界.

::: thm Theorem 3.29: Construction 3.28 is CPA-Secure
若 $F$ 是伪随机函数，则 [Construction 3.28](#prf-cpa-enc) 是一个针对长度为 $n$ 的消息的 CPA 安全定长私钥加密方案.
:::

::: proof collapse 定理之证明
按照上述[两步通用模板](#prf-template)进行证明. 设 $\widetilde{\Pi} = (\widetilde{\text{Gen}}, \widetilde{\text{Enc}}, \widetilde{\text{Dec}})$ 为将 $\Pi$ 中的 $F_k$ 替换为均匀选取的真随机函数 $f \leftarrow \text{Func}_n$ 后得到的假想加密方案. 任取 PPT 敌手 $\mathcal{A}$，设多项式 $q(n)$ 为 $\mathcal{A}(1^n)$ 对加密预言机的查询次数上界.

**第一步：证明 $\left|\Pr[\text{PrivK}_{\mathcal{A}, \Pi}^\text{cpa}(n) = 1] - \Pr[\text{PrivK}_{\mathcal{A}, \widetilde{\Pi}}^\text{cpa}(n) = 1]\right| \leqslant \text{negl}(n)$.**

构造访问函数预言机 $\mathcal{O}: \{0,1\}^n \to \{0,1\}^n$ 的 PPT 区分器 $D(1^n)$ 如下：
1. 运行 $\mathcal{A}(1^n)$. 每当 $\mathcal{A}$ 向加密预言机查询消息 $m \in \{0,1\}^n$ 时，$D$ 均匀选取 $r \leftarrow \{0,1\}^n$，查询自身的预言机得到 $y := \mathcal{O}(r)$，并返回密文 $\langle r, y \oplus m \rangle$ 给 $\mathcal{A}$.
2. 当 $\mathcal{A}$ 提交挑战明文对 $m_0, m_1 \in \{0,1\}^n$ 时，$D$ 均匀选取 $b \leftarrow \{0,1\}$ 和 $r^* \leftarrow \{0,1\}^n$，查询 $y^* := \mathcal{O}(r^*)$，并将挑战密文 $\langle r^*, y^* \oplus m_b \rangle$ 返回给 $\mathcal{A}$.
3. 继续按步骤 1 回答 $\mathcal{A}$ 的加密查询，直到 $\mathcal{A}$ 输出猜测 $b'$. 若 $b' = b$ 则 $D$ 输出 $1$，否则输出 $0$.

容易验证：
- 当 $\mathcal{O} = F_k$（$k \leftarrow \{0,1\}^n$）时，$D$ 为 $\mathcal{A}$ 完美模拟了 $\text{PrivK}_{\mathcal{A}, \Pi}^\text{cpa}(n)$，故 $\Pr_{k}[D^{F_k(\cdot)}(1^n) = 1] = \Pr[\text{PrivK}_{\mathcal{A}, \Pi}^\text{cpa}(n) = 1]$；
- 当 $\mathcal{O} = f$（$f \leftarrow \text{Func}_n$）时，$D$ 为 $\mathcal{A}$ 完美模拟了 $\text{PrivK}_{\mathcal{A}, \widetilde{\Pi}}^\text{cpa}(n)$，故 $\Pr_{f}[D^{f(\cdot)}(1^n) = 1] = \Pr[\text{PrivK}_{\mathcal{A}, \widetilde{\Pi}}^\text{cpa}(n) = 1]$.

由 $F$ 是伪随机函数且 $D$ 是 PPT 算法，立得两者之差不超过某个可忽略函数 $\text{negl}(n)$.

**第二步：证明 $\Pr[\text{PrivK}_{\mathcal{A}, \widetilde{\Pi}}^\text{cpa}(n) = 1] \leqslant \dfrac{1}{2} + \dfrac{q(n)}{2^n}$.**

记挑战密文 $\langle r^*, f(r^*) \oplus m_b \rangle$ 中使用的随机数为 $r^*$，记事件 $\mathsf{repeat}$ 为“在回答 $\mathcal{A}$ 的至多 $q(n)$ 次加密预言机查询时，至少有一次也恰好抽到了 $r^*$”.
- **若 $\mathsf{repeat}$ 未发生**：由于真随机函数 $f$ 在不同输入点上的取值相互独立且均匀分布，$\mathcal{A}$ 从所有预言机查询中无法获得关于 $f(r^*)$ 的任何信息，$f(r^*) \oplus m_b$ 就等同于真正的一次性密码本加密，故 $\Pr[\text{PrivK}_{\mathcal{A}, \widetilde{\Pi}}^\text{cpa}(n) = 1 \mid \overline{\mathsf{repeat}}] = \dfrac{1}{2}$.
- **$\mathsf{repeat}$ 发生的概率**：每次预言机查询的随机数独立均匀取自 $\{0,1\}^n$，由[联合界(Union Bound)](appendix.md#union-bound)可知至多 $q(n)$ 个随机数与 $r^*$ 撞车的概率满足 $\Pr[\mathsf{repeat}] \leqslant \dfrac{q(n)}{2^n}$.

结合全概率公式：
$$\begin{aligned}
\Pr[\text{PrivK}_{\mathcal{A}, \widetilde{\Pi}}^\text{cpa}(n) = 1]
&= \Pr[\text{PrivK}_{\mathcal{A}, \widetilde{\Pi}}^\text{cpa}(n) = 1 \wedge \mathsf{repeat}] + \Pr[\text{PrivK}_{\mathcal{A}, \widetilde{\Pi}}^\text{cpa}(n) = 1 \wedge \overline{\mathsf{repeat}}] \\
&\leqslant \Pr[\mathsf{repeat}] + \Pr[\text{PrivK}_{\mathcal{A}, \widetilde{\Pi}}^\text{cpa}(n) = 1 \mid \overline{\mathsf{repeat}}] \leqslant \dfrac{1}{2} + \dfrac{q(n)}{2^n}.
\end{aligned}$$

将两步结论合并，得到：
$$\Pr[\text{PrivK}_{\mathcal{A}, \Pi}^\text{cpa}(n) = 1] \leqslant \dfrac{1}{2} + \dfrac{q(n)}{2^n} + \text{negl}(n).$$
因为 $q(n)$ 是多项式，$q(n)/2^n$ 是可忽略函数，两个可忽略函数之和仍可忽略，故方案 $\Pi$ 是 CPA-Secure 的.
:::

上面的上界 $\dfrac{1}{2} + \dfrac{q(n)}{2^n} + \text{negl}(n)$ 也清晰地给出了方案的具体安全性：敌手的优势由两部分组成，一是区分底层 PRF $F$ 的优势，二是挑战随机数 $r^*$ 与查询随机数发生碰撞的概率 $q(n)/2^n$.

## 工作模式与实际应用中的加密 {#modes-of-operation}

前面构造的 [Construction 3.17](#一个使用-prg-的实例) 和 [Construction 3.28](#prf-cpa-enc) 虽然在理论上清晰优美，但在直接用于工程实践时都有明显短板：前者仅满足 EAV 安全，而两者都只支持定长消息（若将后者简单按块拆分用于变长消息，又会产生 $2$ 倍的密文长度膨胀）. 本节介绍实际系统中如何通过**流密码(Stream Ciphers)**、**分组密码(Block Ciphers)** 以及它们的**工作模式(Modes of Operation)** 来高效、安全地加密任意长度的消息（流密码与分组密码本身的底层设计细节在教材第 7 章展开）.

### 流密码与流密码工作模式

标准定义下的 PRG 输出长度 $\ell(n)$ 是固定的：消息比 $\ell(n)$ 长时无法直接用单密钥加密，消息比 $\ell(n)$ 短时截断输出又白白浪费算力. 实践中用于实例化 PRG 的**流密码**提供了按需、渐进生成伪随机比特流的灵活接口.

::: thm Definition: Stream Cipher Syntax
一个**流密码**由一对确定性算法 $(\text{Init}, \text{Next})$ 组成：
- $\text{Init}$：输入种子 $s$（以及可选的初始化向量 $IV$），输出初始状态 $\mathsf{st}_0$.
- $\text{Next}$：输入当前状态 $\mathsf{st}$，输出一个伪随机比特（或字/块）$y$ 以及更新后的状态 $\mathsf{st}'$.

在此基础上定义辅助算法 $\text{GetBits}(\mathsf{st}_0, 1^\ell)$：连续调用 $\ell$ 次 $(y_i, \mathsf{st}_i) := \text{Next}(\mathsf{st}_{i-1})$，输出 $\ell$ 比特串 $y = y_1 \cdots y_\ell$ 与最终状态 $\mathsf{st}_\ell$；记 $\text{GetBits}_1$ 为仅返回比特串 $y$ 的版本.
:::

流密码的安全性取决于它是否接收初始化向量 $IV$：
- **不带 $IV$ 的流密码**：本质上就是输出长度可按需伸缩的 PRG. 若对任意多项式 $\ell(n) > n$，函数 $G^\ell(s) := \text{GetBits}_1(\text{Init}(s), 1^{\ell(n)})$ 都是安全的 PRG，则称该流密码是安全的.
- **带 $IV$ 的流密码**：要求在同一密钥 $s$ 下填入不同的 $IV$ 时，输出的密钥流彼此独立且均匀随机 —— 这本质上就是 PRF 的性质. 形式化地，若对任意多项式 $\ell(n)$，带密钥函数 $F_s^\ell(IV) := \text{GetBits}_1(\text{Init}(s, IV), 1^{\ell(n)})$ 都是安全的 PRF，则称该流密码是安全的.

实践中通常采用专用的高速流密码（如 ChaCha20），但理论上也可以直接由任意 PRF $F$ 构造出带 $IV$ 的流密码：

::: thm Construction 3.30: Stream Cipher from a PRF
令 $F$ 为保长伪随机函数，构造接收 $\frac{3}{4}n$ 比特 $IV$、每次输出 $n$ 比特块的流密码 $(\text{Init}, \text{Next})$：
- $\text{Init}(s, IV)$：对 $s \in \{0,1\}^n, IV \in \{0,1\}^{3n/4}$，输出初始状态 $\mathsf{st} = (s, IV, 0)$.
- $\text{Next}(\mathsf{st})$：解析 $\mathsf{st} = (s, IV, i)$，输出 $y := F_s(IV \| \langle i \rangle)$ 及新状态 $\mathsf{st}' = (s, IV, i+1)$，其中 $\langle i \rangle$ 为整数 $i$ 的 $n/4$ 比特二进制编码（支持同一 $IV$ 下最多生成 $2^{n/4}$ 个块）.
:::

有了流密码 $(\text{Init}, \text{Next})$，对任意长度消息进行加密主要有两种工作模式：

1. **同步模式(Synchronized Mode)**：适用于在线会话且信道保证消息按序到达、不丢包（如 TCP 会话）的场景. 通信双方共享会话密钥 $k$ 并各自调用 $\text{Init}(k)$ 得到相同的初始状态 $\mathsf{st}_0$. 每当发送方要加密消息 $m$ 时，推进自身状态 $(y, \mathsf{st}_S') := \text{GetBits}(\mathsf{st}_S, 1^{|m|})$ 并发送 $c := m \oplus y$；接收方收到 $c$ 后同样推进本地状态取出等长密钥流 $y$ 解密.
   - **特点**：这是一种**有状态加密(stateful encryption)**，无需使用 $IV$，且**没有任何密文膨胀**（$|c| = |m|$）；只要底层流密码安全，在适用于有状态方案的 CPA 定义下就是安全的（双向通信则需共享两个独立密钥）.
2. **非同步模式(Unsynchronized Mode)**：当需要无状态加密时，使用带 $IV$ 的流密码即可给出与 [Construction 3.28](#prf-cpa-enc) 完全平行的变长消息 CPA 安全方案：

::: thm Construction 3.31: Unsynchronized Stream-Cipher Mode
令 $(\text{Init}, \text{Next})$ 为接收 $n$ 比特 $IV$ 的安全流密码，构造支持任意长度消息的私钥加密方案：
- $\text{Gen}(1^n)$：均匀选择密钥 $k \leftarrow \{0,1\}^n$.
- $\text{Enc}_k(m)$：对任意消息 $m \in \{0,1\}^*$，均匀选择 $IV \leftarrow \{0,1\}^n$，输出密文 $\langle IV,\, \text{GetBits}_1(\text{Init}(k, IV), 1^{|m|}) \oplus m \rangle$.
- $\text{Dec}_k(\langle IV, c \rangle)$：输出明文 $m := \text{GetBits}_1(\text{Init}(k, IV), 1^{|c|}) \oplus c$.
:::

与 Theorem 3.29 的证明完全相同，只要带 $IV$ 的流密码满足上述 PRF 安全性，Construction 3.31 就是 CPA-Secure 的.

### 分组密码与分组密码工作模式

**分组密码(Block Cipher)** 其实就是固定密钥长度与块长度的（强）伪随机置换（如块长度 $128$ 比特的 AES）. 为简便起见，下面假设密钥长度与块长度均为 $n$，且待加密消息长度是 $n$ 的整数倍，记为 $m = m_1, m_2, \ldots, m_\ell$，其中 $m_i \in \{0,1\}^n$（非整数倍长度的消息可通过无歧义填充如在末尾附加 `1` 和若干个 `0`，或第五章将介绍的 PKCS #7 填充对齐到 $n$ 的倍数）.

下面对比四种最经典的分组密码工作模式：

#### 电码本模式 (ECB Mode)

**电码本模式(Electronic Code Book, ECB)**{.marker}是最朴素的模式：直接对每个明文分组独立调用分组密码，即
$$c := \big(F_k(m_1),\, F_k(m_2),\, \ldots,\, F_k(m_\ell)\big),$$
解密时对每个分组分别作用 $F_k^{-1}$ 即可.

<EcbModeDiagram />

ECB 模式是确定性的，因此不可能满足 CPA 安全；更糟糕的是，它**甚至连最基本的 EAV 安全都不满足**！原因在于明文中重复出现的相同分组会在密文中产生完全相同的密文分组，攻击者只需观察密文中是否存在重复块，就能轻易区分 $m_0 = (0^n, 0^n)$ 与 $m_1 = (0^n, 1^n)$. 经典的“ECB 企鹅图”直观展示了这一致命缺陷——对图像按块做 ECB 加密后，背景等相同像素块依然映射为相同的密文块，原图的轮廓特征一览无余. 因此，**在实际应用中绝对不应使用 ECB 模式**.

![](../../assets/images/crypto/fig3-5-ecb-penguin.jpg)

#### 密码分组链接模式 (CBC Mode) {#cbc-mode}

在**密码分组链接模式(Cipher Block Chaining, CBC)**{.marker}中，加密时先均匀选取一个随机初始化向量 $IV \leftarrow \{0,1\}^n$，令 $c_0 := IV$，随后将每个明文块先与前一个密文块异或，再送入分组密码：
$$c_i := F_k(c_{i-1} \oplus m_i), \quad i = 1, \ldots, \ell.$$
最终输出密文 $(c_0, c_1, \ldots, c_\ell)$（密文比明文长 $n$ 比特）. 解密时则计算
$$m_i := F_k^{-1}(c_i) \oplus c_{i-1}, \quad i = 1, \ldots, \ell.$$

<CbcModeDiagram />

::: thm Theorem 3.32: CBC Mode is CPA-Secure
若 $F$ 是伪随机置换，则 CBC 模式是 CPA-Secure 的.
:::

- **优缺点**：CBC 模式的**解密是可以高度并行的**（因为所有 $c_{i-1}$ 都已知），但**加密必须严格串行执行**（计算 $c_i$ 依赖前一步刚算出的 $c_{i-1}$），且解密需要用到逆置换 $F_k^{-1}$ 以及明文填充.
- **反面教材——链式 CBC 模式(Chained CBC Mode)**：早期 SSL 3.0 与 TLS 1.0 为了省去每条消息额外传输 $n$ 比特 $IV$ 的带宽开销，采用了一种有状态变体：第一条消息 $(m_1, m_2, m_3)$ 使用随机 $IV$ 加密得到 $(IV, c_1, c_2, c_3)$，而下一条消息 $(m_4, m_5)$ 直接复用上一条密文的最后一个分组 $c_3$ 作为自己的 $IV$.

<ChainedCbcDiagram />

表面上看，连续加密这两条消息生成的密文块与把 $(m_1, \ldots, m_5)$ 拼成单条长消息用标准 CBC 加密一模一样，似乎同样安全；但它在自适应选择明文攻击下却是**不安全**的！原因在于敌手在提交第二条消息之前就已经提前看到了将被用作 $IV$ 的 $c_3$：假如敌手猜测第一块明文 $m_1 \in \{m_1^0, m_1^1\}$，只需在观察到 $(IV, c_1, c_2, c_3)$ 后请求加密构造好的 $m_4 := IV \oplus m_1^0 \oplus c_3$，那么生成的 $c_4 = F_k(c_3 \oplus m_4) = F_k(IV \oplus m_1^0)$ 将满足
$$c_4 = c_1 \iff m_1 = m_1^0,$$
从而直接泄露 $m_1$（现实中著名的 TLS **BEAST 攻击** 正是基于这一原理）. 这也再次警示我们：绝不能凭直觉对密码方案做看似无害的微调.

#### 输出反馈模式 (OFB Mode)

**输出反馈模式(Output Feedback, OFB)**{.marker}本质上是用分组密码构造流密码后的非同步模式：均匀选取 $IV \leftarrow \{0,1\}^n$，令 $y_0 := IV$，通过不断迭代 $y_i := F_k(y_{i-1})$ 生成伪随机密钥流，再与明文块逐块异或 $c_i := y_i \oplus m_i$，输出密文 $(IV, c_1, \ldots, c_\ell)$.

<OfbModeDiagram />

与 CBC 相比，OFB 只要 $F$ 是 PRF（甚至不必是可逆置换）即可保证 CPA 安全，无需明文填充（最后一块直接截断密钥流即可），且密钥流 $y_1, y_2, \ldots$ 的生成完全不依赖明文，因此支持事前离线预计算；此外，OFB 的有状态链式变体（复用最后一个 $y_\ell$ 作为下一条消息的起始状态且不公开传输 $y_\ell$）等价于同步流密码模式，依然是安全的. 不过它的密钥流生成过程本身仍然是串行的.

#### 计数器模式 (CTR Mode) {#ctr-mode}

**计数器模式(Counter, CTR)**{.marker}同样属于非同步流密码模式（与 Construction 3.30 一脉相承）：加密 $\ell < 2^{n/4}$ 个分组的消息时，先均匀选取 $IV \leftarrow \{0,1\}^{3n/4}$，对 $i = 1, 2, \ldots, \ell$ 独立计算密钥流分组
$$y_i := F_k(IV \| \langle i \rangle), \qquad c_i := y_i \oplus m_i,$$
其中 $\langle i \rangle$ 为计数器 $i$ 的 $n/4$ 比特编码，最终输出密文 $(IV, c_1, \ldots, c_\ell)$（$IV$ 与计数器的位宽分配只需总和为 $n$，更长的 $IV$ 能换取更好的具体安全界，但会限制单条消息的最大块数）.

<CtrModeDiagram />

CTR 模式兼具几乎所有实用优势：**加密和解密都可以完全并行化**、支持**随机访问**（只需一次 $F_k$ 求值即可单独解密第 $i$ 个块）、无需 $F$ 可逆、无需填充、支持离线预计算密钥流，因此是现代密码工程中最受青睐的工作模式之一.

::: thm Theorem 3.33: CTR Mode is CPA-Secure
若 $F$ 是伪随机函数，则 CTR 模式在多消息加密下是 CPA-Secure 的.
:::

::: proof collapse 定理之证明
直接对多消息实验 $\text{PrivK}_{\mathcal{A}, \Pi}^\text{LR-cpa}(n)$ 套用[两步证明模板](#prf-template)（直接证明多消息情形不仅同样简洁，还能得到更紧的具体安全界）. 设 $\mathcal{A}$ 至多向 $\text{LR}_{k,b}$ 预言机发起 $q(n)$ 次查询，且每次查询的消息少于 $2^{n/4}$ 个块.

1. **理想化替换**：将 $F_k$ 替换为真随机函数 $f \leftarrow \text{Func}_n$ 得到假想方案 $\widetilde{\Pi}$. 与 Theorem 3.29 第一步完全类似，通过归约到 $F$ 的伪随机性可得
   $$\left|\Pr[\text{PrivK}_{\mathcal{A}, \Pi}^\text{LR-cpa}(n) = 1] - \Pr[\text{PrivK}_{\mathcal{A}, \widetilde{\Pi}}^\text{LR-cpa}(n) = 1]\right| \leqslant \text{negl}(n).$$
2. **纯概率分析**：记第 $i$ 次预言机查询随机抽取的初始化向量为 $IV_i \in \{0,1\}^{3n/4}$，记事件 $\mathsf{repeat}$ 为“存在某两次不同查询 $i \neq j$ 使得 $IV_i = IV_j$”.
   - **若 $\mathsf{repeat}$ 未发生**：所有 $IV_i$ 互不相同，因此不同查询之间送入 $f$ 的输入 $IV_i \| \langle c \rangle$ 绝不相同；而同一次查询内部由于计数器 $\langle 1 \rangle, \langle 2 \rangle, \ldots$ 递增，送入 $f$ 的输入也互不相同. 这意味着**整个实验过程中对真随机函数 $f$ 的所有调用输入全都互不相同**！于是所有密钥流块 $y$ 都是完全独立且均匀随机的比特串，返回的密文与挑战比特 $b$ 完全独立，敌手猜中 $b$ 的概率严格等于 $\dfrac{1}{2}$.
   - **$\mathsf{repeat}$ 发生的概率**：在大小为 $2^{3n/4}$ 的集合中独立均匀抽取 $q(n)$ 个元素，由附录[生日界引理（Lemma A.15）](appendix.md#birthday-bound)可知发生碰撞的概率满足
     $$\Pr[\mathsf{repeat}] \leqslant \dfrac{q(n)^2}{2^{3n/4 + 1}}.$$

合并两步可得：
$$\Pr[\text{PrivK}_{\mathcal{A}, \Pi}^\text{LR-cpa}(n) = 1] \leqslant \dfrac{1}{2} + \dfrac{q(n)^2}{2^{3n/4 + 1}} + \text{negl}(n).$$
由于 $q(n)$ 为多项式，第二项同样是可忽略函数，得证.
:::

#### 实践中的安全性考量

在实际部署上述分组密码工作模式时，有三个细节尤为关键：

1. **块长度与具体安全界**：从 CTR 模式的界 $\dfrac{q^2}{2^{3n/4+1}}$ 可以看出块长度 $n$ 对具体安全性的决定性影响. 若使用老旧的 $64$ 比特分组密码（$n=64$），大约加密 $q \approx 2^{3n/8} = 2^{24} \approx 1.7 \times 10^7$ 条消息就会大概率发生 $IV$ 碰撞（见[生日界](appendix.md#birthday-bound)），这在现代高速网络中极易触达；即便对 $n=128$ 的 AES，若要求 $IV$ 碰撞概率不超过 $2^{-32}$，解 $q^2 / 2^{97} \leqslant 2^{-32}$ 也只能用同一密钥安全加密约 $q \approx 2^{32}$ 条消息. 此外，实际分组密码是 PRP 而非真 PRF，将 PRP 当作 PRF 使用（[Proposition 3.26](#prp-implies-prf) / [Proposition A.16](appendix.md#prp-implies-prf)）还会引入约 $b^2 / 2^n$ 的生日区分损失（$b$ 为加密的总分组数）.
2. **$IV$ 误用(IV Misuse)的不同后果**：
   - **$IV$ 重复**：对 OFB 和 CTR 这类“流密码型”模式是**灾难性的**——相同的 $IV$ 会产生完全相同的伪随机密钥流，两条密文直接异或就会得到两条明文的异或 $c \oplus c' = m \oplus m'$；而 CBC 模式在 $IV$ 重复时虽然也会泄露前缀是否相同等信息，但一旦从某个块开始明文不同，后续输入给分组密码的值就会迅速发散.
   - **$IV$ 可预测但不重复**（例如用单调递增计数器作为 $IV$）：此时 **CTR 模式依然完全安全**（Theorem 3.33 的证明只要求 $IV$ 互不相同，根本不需要 $IV$ 随机不可预测！），但 **CBC 模式则会彻底崩溃**（正如前面链式 CBC 模式的攻击所示）.
3. **消息篡改(Message Tampering)**：上述**所有**工作模式都只提供机密性，完全不提供消息完整性保护——这正是下一章消息认证码要解决的问题.

### 基于 Nonce 的加密

既然 CTR 模式实际上只需要“每次加密使用的 $IV$ 绝不重复”，而不需要它真正随机，我们就可以换一种语法来刻画私钥加密，把不重复的临时值 **$\mathsf{nonce}$ (Number used once)**{.marker} 显式作为加密与解密的输入参数（在实践中可由上层应用通过包序号计数器等方式维护并保证永不重复）：

::: thm Definition 3.34: Nonce-Based Encryption Scheme {#nonce-enc-def}
一个**基于 Nonce 的私钥加密方案**由三个 PPT 算法 $(\text{Gen}, \text{Enc}, \text{Dec})$ 组成：
- $\text{Gen}(1^n)$：输出密钥 $k$（$|k| \geqslant n$）.
- $\text{Enc}_k(\mathsf{nonce}, m)$：输入密钥 $k$、临时值 $\mathsf{nonce} \in \{0,1\}^*$ 和明文 $m \in \{0,1\}^*$，输出密文 $c$.
- $\text{Dec}_k(\mathsf{nonce}, c)$：输入密钥 $k$、$\mathsf{nonce}$ 和密文 $c$，输出明文 $m \in \{0,1\}^*$ 或错误符号 $\perp$.

正确性要求对任意 $n$、任意 $k \leftarrow \text{Gen}(1^n)$、任意 $\mathsf{nonce} \in \{0,1\}^*$ 和 $m \in \{0,1\}^*$，都有 $\text{Dec}_k(\mathsf{nonce}, \text{Enc}_k(\mathsf{nonce}, m)) = m$.
:::

对应的多消息 CPA 安全实验 $\text{PrivK}_{\mathcal{A}, \Pi}^\text{LR-ncpa}(n)$ 将左-右预言机改为三输入预言机 $\text{LR}_{k,b}(\mathsf{nonce}, m_0, m_1) := \text{Enc}_k(\mathsf{nonce}, m_b)$，允许敌手**自行指定每次查询的 $\mathsf{nonce}$**，唯一的限制是**敌手绝不能在两次查询中重复提交相同的 $\mathsf{nonce}$**.

::: thm Definition 3.35: CPA-Security for Nonce-Based Encryption
对于基于 Nonce 的私钥加密方案 $\Pi$，若对所有 PPT 攻击者 $\mathcal{A}$，存在可忽略函数 $\text{negl}(n)$ 使得对 $\forall\, n$，
$$\Pr[\text{PrivK}_{\mathcal{A}, \Pi}^\text{LR-ncpa}(n) = 1] \leqslant \dfrac{1}{2} + \text{negl}(n),$$
则称 $\Pi$ 是 CPA-Secure 的.
:::

直接将 CTR 模式中的随机 $IV$ 替换为输入的 $\mathsf{nonce}$（且无需再把 $IV$ 拼入密文中重复传输，只要接收方同步知道 $\mathsf{nonce}$），就立刻得到了一个**确定性但却满足 CPA 安全**的 Nonce-based 加密方案（这与前面“无状态标准加密方案若满足 CPA 安全则必须是概率算法”并不矛盾，因为这里的语法变了）. 相比随机选取 $IV$，基于 Nonce 的加密有三大显著优势：
1. **无需高质量随机数源**：在嵌入式设备等难以高效生成真随机数的环境中，直接用计数器作 $\mathsf{nonce}$ 即可；
2. **支持更短的 Nonce 且零密文膨胀**：无需担心短随机 $IV$ 的生日碰撞问题，若双方已通过序号同步 $\mathsf{nonce}$ 甚至不必随密文发送它；
3. **更紧的具体安全界**：由于规则保证了 $\mathsf{repeat}$ 事件概率严格为 $0$，Theorem 3.33 证明中的生日碰撞项 $q^2 / 2^{3n/4+1}$ 直接消失（当然，这也要求上层应用必须严格履行“绝不重用 Nonce”的契约）.


