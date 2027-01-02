---
title: "Appendix A: Mathematical Background"
status: done
order: 99
tags: [密码学, 附录, 生日界, 概率论, 有限域]
sidebar: true
collapsed: false
---

# Appendix A: 数学背景

本附录整理了《现代密码学导论》前五章及后续章节中反复用到的基础数学结论（对应教材 Appendix A），包括常用不等式、渐近记号、基础概率论、**生日问题（Birthday Problem）**与**有限域（Finite Fields）**，方便在阅读正文证明时随时跳转查阅.

## A.1 常用恒等式与不等式 {#identities}

::: thm Theorem A.1: Binomial Expansion Theorem
设 $x, y \in \mathbb{R}$，$n$ 为正整数，则
$$(x + y)^n = \sum_{i = 0}^{n} \binom{n}{i} x^i y^{n - i}.$$
:::

::: thm Proposition A.2
对所有 $x \geqslant 1$，有
$$\left(1 - \frac{1}{x}\right)^x \leqslant e^{-1}.$$
:::

::: thm Proposition A.3 {#ineq-exp}
对所有 $x \in \mathbb{R}$，有
$$1 - x \leqslant e^{-x}.$$
:::

::: thm Proposition A.4 {#ineq-exp-lower}
对所有 $0 \leqslant x \leqslant 1$，有
$$e^{-x} \leqslant 1 - \left(1 - \frac{1}{e}\right) x \leqslant 1 - \frac{x}{2}.$$
:::

## A.2 渐近记号 {#asymptotic}

::: thm Definition A.5: Asymptotic Notation
设 $f(n), g(n)$ 为从非负整数映射到非负实数的函数：

- $f(n) = \mathcal{O}(g(n))$：存在正常数 $c$ 和 $n'$，使得对所有 $n > n'$ 有 $f(n) \leqslant c \cdot g(n)$.
- $f(n) = \Omega(g(n))$：存在正常数 $c$ 和 $n'$，使得对所有 $n > n'$ 有 $f(n) \geqslant c \cdot g(n)$.
- $f(n) = \Theta(g(n))$：存在正常数 $c_1, c_2$ 和 $n'$，使得对所有 $n > n'$ 有 $c_1 \cdot g(n) \leqslant f(n) \leqslant c_2 \cdot g(n)$.
- $f(n) = o(g(n))$：$\displaystyle\lim_{n \to \infty} \frac{f(n)}{g(n)} = 0$.
- $f(n) = \omega(g(n))$：$\displaystyle\lim_{n \to \infty} \frac{f(n)}{g(n)} = \infty$.
:::

::: example Example A.6
设 $f(n) = n^4 + 3n + 500$，则：
- $f(n) = \mathcal{O}(n^4)$，且 $f(n) = \Theta(n^4)$；
- $f(n) = \mathcal{O}(n^5)$，实际上 $f(n) = o(n^5)$；
- $f(n) = \Omega(n^3 \log n)$，实际上 $f(n) = \omega(n^3 \log n)$.
:::

## A.3 基础概率论 {#probability}

设 $E$ 为事件，记 $\overline{E}$ 为其补事件，有 $\Pr[E] = 1 - \Pr[\overline{E}]$. 记 $E_1 \wedge E_2$ 为两事件同时发生，$E_1 \vee E_2$ 为至少发生其一；若 $\Pr[E_1 \wedge E_2] = \Pr[E_1]\cdot\Pr[E_2]$，则称 $E_1$ 与 $E_2$ **独立**.

::: thm Proposition A.7: Union Bound {#union-bound}
对任意事件 $E_1, E_2$，有
$$\Pr[E_1 \vee E_2] \leqslant \Pr[E_1] + \Pr[E_2].$$
反复应用即可推广至任意有限个事件 $E_1, \ldots, E_k$：
$$\Pr\left[\bigvee_{i = 1}^{k} E_i\right] \leqslant \sum_{i = 1}^{k} \Pr[E_i].$$
:::

当 $\Pr[E_2] \neq 0$ 时，定义条件概率 $\Pr[E_1 \mid E_2] := \dfrac{\Pr[E_1 \wedge E_2]}{\Pr[E_2]}$，从而 $\Pr[E_1 \wedge E_2] = \Pr[E_1 \mid E_2] \cdot \Pr[E_2]$. 由此立得贝叶斯定理：

::: thm Theorem A.8: Bayes' Theorem {#bayes}
若 $\Pr[E_2] \neq 0$，则
$$\Pr[E_1 \mid E_2] = \frac{\Pr[E_2 \mid E_1] \cdot \Pr[E_1]}{\Pr[E_2]}.$$
:::

设 $E_1, \ldots, E_n$ 为两两互斥事件（$\Pr[E_i \wedge E_j] = 0$，对 $\forall\, i \neq j$），且 $\Pr[E_i] > 0$，则对任意事件 $F$ 有
$$\Pr[F] \geqslant \sum_{i = 1}^{n} \Pr[F \wedge E_i] = \sum_{i = 1}^{n} \Pr[F \mid E_i] \cdot \Pr[E_i],$$
当 $\Pr[E_1 \vee \cdots \vee E_n] = 1$ 时取等号（即全概率公式）. 特别地，将联合界按“此前事件均未发生”做条件展开，可以得到一个更紧的上界（例如在 [CBC-MAC 平滑性证明](chapter4.md#cbc-mac-prf)中用于逐步骤限制碰撞概率）：

::: thm Proposition A.9: Sequential Union Bound {#sequential-union}
对任意事件 $E_1, \ldots, E_n$，有
$$\Pr\left[\bigvee_{i = 1}^{n} E_i\right] \leqslant \Pr[E_1] + \sum_{i = 2}^{n} \Pr\left[E_i \,\middle|\, \overline{E_1} \wedge \cdots \wedge \overline{E_{i - 1}}\right].$$
:::

> 教材 A.3 节后续的马尔可夫不等式、切比雪夫不等式与切尔诺夫界（Proposition A.10–A.14）仅在第 8.3 节中使用，此处暂略.

## A.4 生日问题 {#birthday-problem}

若从大小为 $N$ 的集合中**独立、均匀随机地**抽取 $q$ 个元素 $y_1, \ldots, y_q$，那么至少存在一对不同下标 $i \neq j$ 满足 $y_i = y_j$（称为发生了一次**碰撞 collision**{.marker}）的概率是多少？记这一概率为 $\operatorname{coll}(q, N)$.

它直接对应经典的“生日问题”：假设一年有 $N = 365$ 天且每个人的生日独立均匀分布，需要多少人才能使“至少有两人同一天生日”的概率达到 $1/2$？令人意外的是，答案只需 **$q = 23$** 人即可使 $\operatorname{coll}(23, 365) \geqslant 1/2$. 一般地，当 $q \leqslant \sqrt{2N}$ 时，碰撞概率具有精确的量级 $\Theta(q^2 / N)$——换句话说，只需采样 $q = \Theta(\sqrt{N})$ 个元素，碰撞概率就会上升到常数级别.

::: thm Lemma A.15: Birthday Bound {#birthday-bound}
固定正整数 $N$. 若从大小为 $N$ 的集合中独立均匀随机抽取 $q \leqslant \sqrt{2N}$ 个元素 $y_1, \ldots, y_q$，则碰撞概率 $\operatorname{coll}(q, N)$ 满足：
$$\frac{q(q - 1)}{4N} \leqslant 1 - e^{-q(q - 1) / (2N)} \leqslant \operatorname{coll}(q, N) \leqslant \frac{q(q - 1)}{2N}.$$
特别的，上述**上界对任意正整数 $q$ 均成立**，且常简写为
$$\operatorname{coll}(q, N) \leqslant \frac{q^2}{2N}.$$
:::

::: proof collapse 引理之证明
**上界**（对任意 $q$ 成立）：记 $\mathsf{Coll}_{i,j}$ 为事件 $y_i = y_j$（$i < j$），显然 $\Pr[\mathsf{Coll}_{i,j}] = 1/N$. 整个碰撞事件为 $\mathsf{Coll} = \bigvee_{i < j} \mathsf{Coll}_{i,j}$，由[联合界](#union-bound)即得：
$$\Pr[\mathsf{Coll}] \leqslant \sum_{1 \leqslant i < j \leqslant q} \Pr[\mathsf{Coll}_{i,j}] = \binom{q}{2} \cdot \frac{1}{N} = \frac{q(q - 1)}{2N} < \frac{q^2}{2N}.$$

**下界**（$q \leqslant \sqrt{2N}$）：记 $\mathsf{NoColl}_i$ 为前 $i$ 个元素 $y_1, \ldots, y_i$ 互不相同（无碰撞）的事件，显然 $\mathsf{NoColl}_q = \overline{\mathsf{Coll}}$，且 $\mathsf{NoColl}_q$ 蕴含所有 $\mathsf{NoColl}_i$（$i \leqslant q$）. 因此：
$$\Pr[\mathsf{NoColl}_q] = \Pr[\mathsf{NoColl}_1] \cdot \prod_{i = 1}^{q - 1} \Pr[\mathsf{NoColl}_{i + 1} \mid \mathsf{NoColl}_i].$$
显然 $\Pr[\mathsf{NoColl}_1] = 1$. 若 $\mathsf{NoColl}_i$ 已发生，则 $\{y_1, \ldots, y_i\}$ 恰好占用了 $i$ 个互异元素，新抽取的 $y_{i+1}$ 不与它们撞车的概率为 $1 - i/N$，于是：
$$\Pr[\mathsf{NoColl}_q] = \prod_{i = 1}^{q - 1} \left(1 - \frac{i}{N}\right).$$
对每一项应用 [Proposition A.3](#ineq-exp)（$1 - x \leqslant e^{-x}$），得：
$$\Pr[\mathsf{NoColl}_q] \leqslant \prod_{i = 1}^{q - 1} e^{-i / N} = \exp\!\left(-\sum_{i = 1}^{q - 1} \frac{i}{N}\right) = e^{-q(q - 1) / (2N)}.$$
取补事件即得 $\operatorname{coll}(q, N) = 1 - \Pr[\mathsf{NoColl}_q] \geqslant 1 - e^{-q(q - 1) / (2N)}$. 又因 $q \leqslant \sqrt{2N}$ 时 $\dfrac{q(q - 1)}{2N} < 1$，再应用 [Proposition A.4](#ineq-exp-lower)（$e^{-x} \leqslant 1 - x/2$）即得：
$$1 - e^{-q(q - 1) / (2N)} \geqslant \frac{q(q - 1)}{4N}.$$
:::

作为生日界在密码学中的经典应用，我们给出 [Chapter 3 中 Proposition 3.26](chapter3.md#prp-implies-prf) 的严格证明：任意输出长度足够长的**伪随机置换（PRP）**同时也是一个**伪随机函数（PRF）**，但其具体安全性会付出约 $q^2 / 2^{\ell_\text{out}(n) + 1}$ 的生日区分损失.

::: thm Proposition A.16: PRP implies PRF {#prp-implies-prf}
若 $F$ 是伪随机置换且满足输出（分组）长度 $\ell_\text{out}(n) \geqslant n$，则 $F$ 同时也是一个伪随机函数.
:::

::: proof collapse 命题之证明
为简化记号，设 $\ell_\text{in}(n) = \ell_\text{out}(n) = n$. 只需证明：对于任何仅发起 $q = q(n)$ 次互不重复查询的（甚至算力无界的确定性）区分器 $D$，真随机函数 $f \leftarrow \text{Func}_n$ 与真随机置换 $f \leftarrow \text{Perm}_n$ 在其视角下的区分优势不超过生日界：
$$\left|\Pr_{f \leftarrow \text{Func}_n}\left[D^{f(\cdot)}(1^n) = 1\right] - \Pr_{f \leftarrow \text{Perm}_n}\left[D^{f(\cdot)}(1^n) = 1\right]\right| < \frac{q^2}{2^{n + 1}}.$$

直观上，区分真随机函数与真随机置换的唯一办法就是观察到一次输出碰撞（两个不同输入得到了相同输出）. 正式地，记 $\mathsf{Coll}$ 为 $D$ 收到的 $q$ 个回答中至少有两个相等的事件，记 $\mathsf{distinct} \subset (\{0,1\}^n)^q$ 为所有分量两两互异的 $q$ 元组集合.

因为 $D$ 是确定性的，它是否输出 $1$ 完全取决于收到的 $q$ 个回答元组，记使 $D$ 输出 $1$ 的回答元组集合为 $S \subseteq (\{0,1\}^n)^q$.
- 当 $f \leftarrow \text{Perm}_n$ 时，回答元组均匀分布于 $\mathsf{distinct}$ 上，故 $\Pr_{f \leftarrow \text{Perm}_n}[D^{f(\cdot)}(1^n) = 1] = \dfrac{|S \cap \mathsf{distinct}|}{|\mathsf{distinct}|}$.
- 当 $f \leftarrow \text{Func}_n$ 时，每个 $q$ 元组出现概率均为 $2^{-nq}$，在条件 $\overline{\mathsf{Coll}}$（即回答元组落入 $\mathsf{distinct}$）下：
  $$\Pr_{f \leftarrow \text{Func}_n}[D^{f(\cdot)}(1^n) = 1 \mid \overline{\mathsf{Coll}}] = \frac{2^{-nq} \cdot |S \cap \mathsf{distinct}|}{2^{-nq} \cdot |\mathsf{distinct}|} = \frac{|S \cap \mathsf{distinct}|}{|\mathsf{distinct}|} = \Pr_{f \leftarrow \text{Perm}_n}[D^{f(\cdot)}(1^n) = 1].$$

记 $p_0 := \Pr_{f \leftarrow \text{Perm}_n}[D^{f(\cdot)}(1^n) = 1]$，$p_c := \Pr_{f \leftarrow \text{Func}_n}[D^{f(\cdot)}(1^n) = 1 \mid \mathsf{Coll}]$. 由全概率公式：
$$\begin{aligned}
\left|\Pr_{f \leftarrow \text{Func}_n}[D^{f(\cdot)}(1^n) = 1] - p_0\right|
&= \left|p_0 \cdot \Pr[\overline{\mathsf{Coll}}] + p_c \cdot \Pr[\mathsf{Coll}] - p_0\right| \\
&= |p_c - p_0| \cdot \Pr[\mathsf{Coll}] \leqslant \Pr[\mathsf{Coll}].
\end{aligned}$$
由于 $D$ 发起 $q$ 次不同查询，当 $f \leftarrow \text{Func}_n$ 时 $q$ 个输出彼此独立且均匀取自大小为 $N = 2^n$ 的集合. 由 [Lemma A.15](#birthday-bound) 即得 $\Pr[\mathsf{Coll}] = \operatorname{coll}(q, 2^n) \leqslant \dfrac{q(q - 1)}{2^{n+1}} < \dfrac{q^2}{2^{n+1}}$.

对于任意 PPT 区分器，$q(n)$ 为多项式，$q(n)^2 / 2^{n+1}$ 是可忽略函数；再结合 $F$ 是伪随机置换（$F_k$ 与随机置换不可区分），由三角不等式立得 $F$ 是伪随机函数.
:::

## A.5 有限域 {#finite-fields}

密码学中的多项式认证（如 [GMAC 与 Poly1305](chapter4.md#gmac-poly1305)）建立在**有限域**上. 这里仅列出最核心的定义与结论，更完整的抽象代数内容可参阅相关教材.

::: thm Definition A.17: Finite Field {#finite-field-def}
一个<strong class="marker">（有限）域</strong>是一个（有限）集合 $\mathbb{F}$ 连同两个二元运算 $+$（加法）和 $\cdot$（乘法），满足：

1. $(\mathbb{F}, +)$ 构成**阿贝尔群（交换群）**，其单位元记作 $0$；元素 $a$ 的加法逆元记作 $-a$，并简写 $b + (-a)$ 为 $b - a$.
2. $(\mathbb{F} \setminus \{0\}, \cdot)$ 构成**阿贝尔群**，其单位元记作 $1$；非零元素 $a$ 的乘法逆元记作 $a^{-1}$，并简写 $b \cdot a^{-1}$ 为 $b / a$.
3. **分配律**：对任意 $a, b, c \in \mathbb{F}$，有 $a \cdot (b + c) = ab + ac$.
:::

::: example Example A.18: 素数域 $\mathbb{F}_p$
对任意素数 $p$，集合 $\{0, 1, \ldots, p - 1\}$ 在模 $p$ 加法与模 $p$ 乘法下构成一个有限域，记为 $\mathbb{F}_p$（如 Poly1305 使用的 $p = 2^{130} - 5$）.
:::

有限域中元素的个数称为它的**阶（order）**{.marker}；若 $q = p^r$（$p$ 为素数、整数 $r \geqslant 1$），称 $q$ 为**素数幂（prime power）**{.marker}.

::: thm Theorem A.19–A.21: Structure of Finite Fields
- **(Theorem A.19)** 任何有限域的阶必然是素数幂；反之，对任意素数幂 $q = p^r$，都存在**唯一**（同构意义下）的 $q$ 阶有限域，记为 $\mathbb{F}_q$，其中素数 $p$ 称为 $\mathbb{F}_q$ 的**特征（characteristic）**.
- **(Theorem A.20)** 在特征为 $p$ 的有限域 $\mathbb{F}_q$ 中，对所有 $a \in \mathbb{F}_q$ 都有 $p \cdot a = \underbrace{a + \cdots + a}_{p\text{ 次}} = 0$.
- **(Theorem A.21)** 有限域 $\mathbb{F}_q$ 的非零元乘法群 $(\mathbb{F}_q \setminus \{0\}, \cdot)$ 是一个阶为 $q - 1$ 的**循环群**.
:::

注意，当 $r > 1$（如 $q = 3^2 = 9$ 或 $q = 2^{128}$）时，集合 $\{0, \ldots, q - 1\}$ 在模 $q$ 运算下**不是**域（例如模 $9$ 下 $3$ 没有乘法逆元）！一般特征 $p$ 的扩域 $\mathbb{F}_{p^r}$ 需要通过 $\mathbb{F}_p$ 上的不可约多项式来构造，这是属于抽象代数中的内容，这里只做简单阐述而不加证明：

::: thm Theorem: Construction of Extended Domain

设 $g(x)$ 为 $\mathbb{F}_p$ 上的 $r$ 次不可约多项式，那么域 $E=\mathbb{F}[x]/(g(x))$ 与 $\mathbb{F}_{p^r}$ 同构，其中 $I:=(g(x))=\{g(x)h(x)|h(x) \in \mathbb{F}[x]\}$ 为由 $g(x)$ 生成的理想.

$E=\mathbb{F}[x]/I$ 中的元素（陪集）可表示为 $\overline{f(x)}=f(x)+I=\{f(x)+h(x)|h(x) \in I\}$，其中 $f(x) \in \mathbb{F}[x]$. 记 $\omega=\overline{x}$，则 $E=\{c_0+c_1\omega+\cdots+c_{r-1}\omega^{r-1}|c_0,c_1,\ldots,c_{r-1}\in\mathbb{F}_p\}$.

> 陪集的加法和乘法满足自然定义：$\overline{f_1(x)}+\overline{f_2(x)}=\overline{f_1(x)+f_2(x)}$，$\overline{f_1(x)}\cdot\overline{f_2(x)}=\overline{f_1(x)f_2(x)}$，其中加法与乘法后的结果要先模 $g(x)$ 降次，再模 $p$ 化简系数.

:::

在上述定义中，我们将 $\mathbb{F}_{p^r}$ 与以陪集组成的元素作了同构，而实际上 $\omega$ 不仅可以视为陪集，还可以视为多项式 $g(x)=0$ 的复数根，这样 $\{c_0+c_1\omega+\cdots+c_{r-1}\omega^{r-1}\}$ 就变成了复数域的子集，看上去会更好理解，不过在同构的意义下实际上没有区别.

::: example collapse 构造示例：$\mathbb{F}_4$（二元扩域的最小非平凡例子）
在 $\mathbb{F}_2$ 上取 $2$ 次不可约多项式 $r(x) = x^2 + x + 1$（验证 $r(0) = r(1) = 1 \neq 0$，无根）. 我们引入根 $\omega$ 满足 $\omega^2 = -\omega - 1 = \omega + 1$（因为特征为 $2$），并定义
$$\mathbb{F}_4 = \{0,\, 1,\, \omega,\, \omega + 1\}.$$
- **加法**：按系数模 $2$ 相加（即按位异或），例如 $\omega + (\omega + 1) = 2\omega + 1 = 1$.
- **乘法**：先做多项式乘法（系数模 $2$），再用 $\omega^2 = \omega + 1$ 降次化简，例如 $(\omega + 1)^2 = \omega^2 + 2\omega + 1 = (\omega + 1) + 1 = \omega$.

GMAC 使用的 $\mathbb{F}_{2^{128}}$ 正是以完全相同的思想在 $\mathbb{F}_2$ 上用 $128$ 次不可约多项式构造出来的 —— 每个域元素恰好对应一个 $128$ 比特串，加法就是按位异或 $\oplus$.
:::
