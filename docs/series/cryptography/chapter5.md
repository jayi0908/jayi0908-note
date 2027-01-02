---
title: "Chapter 5: CCA-Security and Authenticated Encryption"
status: done
order: 5
tags: [密码学, CCA 安全, 认证加密]
sidebar: true
collapsed: false
---

# Chapter 5: CCA 安全与认证加密

回顾前两章的内容：第三章探讨了面对**被动窃听者**时如何通过 CPA 安全的加密方案保证**机密性**；第四章探讨了面对**主动篡改者**时如何通过消息认证码（MAC）保证**完整性**. 这自然留下了两个问题：

1. 如果面对的是能够篡改或注入密文的**主动攻击者**，仅靠 CPA 安全还能保住消息的**机密性**吗？这引出了**选择密文攻击安全(CCA-Security)**{.marker}；
2. 在实际系统中，我们如何把加密与认证正确结合起来，**同时实现机密性与完整性**？这引出了现代对称加密的黄金标准 —— **认证加密(Authenticated Encryption, AE)**{.marker}.

## 选择密文攻击与 CCA 安全

初看起来，主动攻击者在信道上篡改密文 $c \to c'$ 似乎只会破坏消息完整性（让接收方解出错误明文 $m'$），怎么会威胁到原消息 $m$ 的机密性呢？关键在于：**接收方解密被篡改的密文 $c'$ 后，往往会在后续交互中表现出可被攻击者观察到的外部行为差异**（例如返回格式报错、断开连接，或是像二战中途岛战役中美军故意发报试探日军反应那样），攻击者可以像“二十个问题”猜谜一样利用这些看似微不足道的反馈，把原本完全未知的明文一点点套出来！

这种允许攻击者构造任意密文诱使接收方解密、并获取部分（乃至全部）解密结果信息的攻击模式，就是我们在第一章三大原则中提过的**选择密文攻击(Chosen-Ciphertext Attack, CCA)**.

### 填充预言机攻击 (Padding-Oracle Attacks)

为了直观展示选择密文攻击在现实世界中的惊人破坏力，我们来看著名的**填充预言机攻击(Padding-Oracle Attack)**{.marker} —— 它曾多次攻破包括早期 SSL/TLS、IPsec 以及各类 Web 框架在内的真实生产系统.

在第三章介绍 [CBC 模式](chapter3.md#cbc-mode)时，我们曾假设明文长度恰好是分组长度的整数倍；而在实际协议中，任意字节长度的明文必须先经过可逆填充(Padding)对齐到分组长度 $L$（以字节为单位，例如 AES 的 $L = 16$）的整数倍后再加密，接收方解密后则先校验并剥离填充. 最常用的标准填充方案是 **PKCS #7 填充**{.marker}：
- 设原始消息末尾需要补充 $b$ 个字节才能对齐到 $L$ 的整数倍，其中 $1 \leqslant b \leqslant L$（注意：即便原消息长度已经是 $L$ 的整数倍，也**必须**额外补满一整块 $b = L$ 个字节，否则接收方无法区分末尾原本就有 `0x01` 与真的补了 $1$ 字节）；
- 填充方式是在消息末尾连续附加 $b$ 个值恰好等于整数 $b$（单字节十六进制表示）的字节：例如缺 $1$ 字节就补 `0x01`，缺 $4$ 字节就补 `0x04040404`.
- 服务器解密时，先按 CBC 模式解出编码后的数据，读取最后一个字节的值 $b$，并检查**末尾 $b$ 个字节是否全都等于 `0xb`**：若是则剥离填充进入正常业务逻辑；若否则返回 `"bad padding"`（填充错误）报文或直接终止会话.

这意味着服务器在无意间充当了攻击者的一个**填充预言机(Padding Oracle)**：攻击者可以向服务器发送任意构造的密文，并根据服务器是否报错获知“解密结果的末尾是否符合 PKCS #7 填充格式”这**仅仅 $1$ 比特**的信息. 令人震惊的是，单凭这 $1$ 比特反馈，攻击者就能在不掌握密钥的情况下**百分百还原出任意截获密文的完整明文**！

为简便起见，设攻击者截获了一个包含两块密文的 CBC 加密报文 $(IV, c_1, c_2)$，对应的底层填充后明文为 $(m_1, m_2)$（每块 $L$ 字节）. 回顾 CBC 解密公式：
$$m_2 = F_k^{-1}(c_2) \oplus c_1.$$
若攻击者将前一块密文替换为 $c_1' := c_1 \oplus \Delta$ 并把篡改后的 $(IV, c_1', c_2)$ 发给服务器解密，解出的第二块明文将精确变为：
$$m_2' = F_k^{-1}(c_2) \oplus (c_1 \oplus \Delta) = m_2 \oplus \Delta$$
（第一块 $m_1'$ 虽然会被彻底打乱，但服务器只检查最后一块 $m_2'$ 的末尾填充，因此 $m_1'$ 变成什么样根本无所谓.）借助这一性质，攻击分两阶段进行：

1. **第一阶段：探测真实填充长度 $b$**
   攻击者从左到右依次翻转 $c_1$ 的第 $1$ 字节、第 $2$ 字节……每次只改一个字节并将 $(IV, c_1', c_2)$ 发给服务器：
   - 如果修改第 $1$ 个字节就触发了 `"bad padding"` 报错，说明服务器把整块 $L$ 个字节全都纳入了填充检查，故必然有 $b = L$；
   - 否则说明第 $1$ 字节属于正文而非填充（$b < L$），继续测试第 $2$ 字节……**第一个触发填充报错的字节位置**，恰好就是填充区最左侧的起始字节，由此立得精确的填充长度 $b$！

2. **第二阶段：从右向左逐字节破译明文**
   已知 $m_2$ 的末尾结构为 $\texttt{0x}M\,\underbrace{\texttt{0x}b\cdots\texttt{0x}b}_{b\text{ 个}}$，假设我们要破译紧挨着填充区的最后一个明文字节 $M$（若 $b = L$ 则整块 $m_2$ 全是填充，直接跳去用 $(IV, c_1)$ 破译 $m_1$ 即可）.
   我们的目标是把末尾 $b$ 个字节篡改成 `0x(b+1)`，同时穷举倒数第 $b+1$ 个字节的异或值 $i \in \{0, 1, \ldots, 255\}$. 为此构造 $L$ 字节差分掩码：
   $$\Delta_i := \texttt{0x00}\cdots\texttt{0x00}\,\texttt{0x}i\,\underbrace{\texttt{0x}(b+1)\cdots\texttt{0x}(b+1)}_{b\text{ 个}} \;\oplus\; \texttt{0x00}\cdots\texttt{0x00}\,\texttt{0x00}\,\underbrace{\texttt{0x}b\cdots\texttt{0x}b}_{b\text{ 个}}.$$
   将 $(IV, c_1 \oplus \Delta_i, c_2)$ 发给服务器后，解密出的 $m_2' = m_2 \oplus \Delta_i$ 末尾 $b+1$ 个字节恰好变为：
   $$\texttt{0x}(M \oplus i)\,\underbrace{\texttt{0x}(b+1)\cdots\texttt{0x}(b+1)}_{b\text{ 个}}.$$
   此时服务器会读取末尾字节 $b+1$ 并检查最后 $b+1$ 个字节是否全为 `0x(b+1)` —— **当且仅当 $\texttt{0x}(M \oplus i) = \texttt{0x}(b+1)$ 时服务器才不会报填充错误**！
   因此，攻击者最多只需尝试 $256$ 个候选值 $\Delta_0, \ldots, \Delta_{255}$，一旦某次服务器未报错，就立即解出该明文字节：
   $$M = \texttt{0x}(b + 1) \oplus \texttt{0x}i.$$
   拿到 $M$ 之后，相当于已知末尾 $b+1$ 个字节，如法炮制将目标填充改成 $b+2$ 个 `0x(b+2)` 即可继续向左解出倒数第 $b+2$ 个字节……如此循环直至还原整个 $m_2$；接着再把截断后的 $(IV, c_1)$ 当作双块密文（将 $IV$ 视作刚才的 $c_1$），用完全相同的手法还原出整个 $m_1$！破译一个字节平均只需 $128$ 次（最坏 $256$ 次）查询，在网络环境中往往不到一秒就能彻底解出明文.

::: example collapse 实例：利用 Padding-Oracle 自动破解验证码 (CAPTCHA)
设某网站业务服务器 $S_W$ 将图形验证码服务独立拆分到了另一台验证码渲染服务器 $S_C$ 上，两台服务器事先共享对称密钥 $k$：
1. 用户加载网页时，$S_W$ 随机挑选一个英文单词 $w$，用 CBC + PKCS #7 加密成密文 $c \leftarrow \text{Enc}_k(w)$ 随网页下发给用户浏览器；
2. 浏览器携带 $c$ 请求验证码服务器 $S_C$，$S_C$ 解密 $c$ 得到单词 $w$ 并渲染成扭曲图片返回给用户识别.

注意在这个架构里，$S_C$ 会解密客户端传来的**任何**密文，一旦填充非法就会返回 HTTP 错误码. 因此自动化爬虫根本不需要用图像识别去硬啃扭曲图片，直接拿 $S_W$ 下发的密文 $c$ 把 $S_C$ 当作填充预言机发起几百次请求，就能直接把验证码明文单词 $w$ 算出来！
:::

### CCA 安全的定义

要从根本上免疫包括填充预言机攻击在内的一切选择密文攻击，我们需要在 IND-CPA 实验的基础上，进一步赋予敌手在**挑战前和挑战后**任意访问**解密预言机** $\text{Dec}_k(\cdot)$ 的能力——唯一的自然限制是：**收到挑战密文 $c$ 后，敌手不能直接把挑战密文 $c$ 本身原封不动地丢进解密预言机**（否则任何加密方案都不可能安全）.

::: thm Definition: CCA Indistinguishability Experiment $\text{PrivK}_{\mathcal{A}, \Pi}^\text{cca}(n)$
令 $\Pi = (\text{Gen}, \text{Enc}, \text{Dec})$ 是一个私钥加密方案，$\mathcal{A}$ 是一个 PPT 攻击者算法. CCA 不可区分性实验 $\text{PrivK}_{\mathcal{A}, \Pi}^\text{cca}(n)$ 定义如下：

1. **准备阶段**：实验者运行 $k \leftarrow \text{Gen}(1^n)$ 生成密钥. 攻击者 $\mathcal{A}(1^n)$ 可自适应查询加密预言机 $\text{Enc}_k(\cdot)$ 与解密预言机 $\text{Dec}_k(\cdot)$，随后提交一对等长明文 $m_0, m_1$.
2. **挑战阶段**：实验者均匀随机选择比特 $b \leftarrow \{0, 1\}$，计算挑战密文 $c \leftarrow \text{Enc}_k(m_b)$ 并将其发给 $\mathcal{A}$.
3. **猜测阶段**：$\mathcal{A}$ 可继续查询 $\text{Enc}_k(\cdot)$ 与 $\text{Dec}_k(\cdot)$，**但禁止向 $\text{Dec}_k(\cdot)$ 查询挑战密文 $c$ 本身**. 最终 $\mathcal{A}$ 输出猜测比特 $b' \in \{0, 1\}$.
4. **判定阶段**：若 $b' = b$ 则实验返回 $1$（称 $\mathcal{A}$ 获胜），否则返回 $0$.
:::

::: thm Definition 5.1: CCA-Security (IND-CCA) {#cca-def}
对于私钥加密方案 $\Pi$，若对所有 PPT 攻击者 $\mathcal{A}$，都存在可忽略函数 $\text{negl}(n)$ 使得对 $\forall\, n$，
$$\Pr[\text{PrivK}_{\mathcal{A}, \Pi}^\text{cca}(n) = 1] \leqslant \dfrac{1}{2} + \text{negl}(n),$$
则称 $\Pi$ 在**选择密文攻击下具备不可区分性(IND-CCA)**，或简称为 **CCA-Secure** 的.
:::

与 CPA 安全完全类似，单消息下的 CCA-Secure 同样等价于多消息下的 CCA-Secure. 这里同样体现了密码学“按最坏情况建模”的设计哲学：现实中的 Padding-Oracle 每次只向敌手泄露报错与否的 $1$ 比特信息  ，而 $\text{PrivK}^\text{cca}$ 中的解密预言机直接把整条解密后的明文完整返回给敌手；既然连完整明文泄露都攻不破，那么满足 IND-CCA 的方案自然能彻底免疫一切形态的部分解密信息泄露攻击.

需要指出的是，**我们在第三章学过的所有加密方案无一满足 CCA 安全**！以 [Construction 3.28](chapter3.md#prf-cpa-enc)（$c = \langle r, F_k(r) \oplus m \rangle$）为例：
- 敌手在准备阶段提交 $m_0 = 0^n$ 和 $m_1 = 1^n$，收到挑战密文 $c = \langle r, s \rangle$；
- 敌手翻转 $s$ 的第一个比特构造新密文 $c' := \langle r, s \oplus (1\|0^{n-1}) \rangle$. 因为 $c' \neq c$，将 $c'$ 提交给解密预言机完全合法.
- 解密预言机返回 $m' = m_b \oplus (1\|0^{n-1})$：若返回 $(1\|0^{n-1})$ 则必有 $b = 0$，若返回 $(0\|1^{n-1})$ 则必有 $b = 1$，敌手以 $100\%$ 概率获胜！

这一例子深刻揭示了 CCA 安全蕴含的一项关键性质——**不可延展性(Non-Malleability)**{.marker}：任何允许攻击者对密文做受控变形从而使解密明文产生可预测关联变化的“可延展”方案，都绝不可能达到 CCA 安全；而在 CCA 安全方案中，敌手对密文的任何修改要么直接解密报错（$\perp$），要么只能解出与原明文毫无关系的随机值.

## 认证加密

### 认证加密的两种等价定义

虽然 CCA 安全解决了主动攻击下的机密性，但它本身并未显式要求消息完整性；而在绝大多数面对主动攻击者的对称密码场景中，我们希望**由同一个方案同时提供机密性与完整性**，这就是**认证加密(Authenticated Encryption, AE)**.

刻画认证加密有两种等价的视角. 第一种最直观的思路是将**机密性（IND-CCA）**{.marker}与**完整性（密文不可伪造）**{.marker}分开独立定义再取交集：

::: thm Definition 5.2 & 5.3: Unforgeable Encryption & Authenticated Encryption {#ae-def-1}
对于私钥加密方案 $\Pi = (\text{Gen}, \text{Enc}, \text{Dec})$ 与 PPT 敌手 $\mathcal{A}$，定义**不可伪造加密实验** $\text{Enc-Forge}_{\mathcal{A}, \Pi}(n)$：
1. 实验者生成 $k \leftarrow \text{Gen}(1^n)$；
2. $\mathcal{A}(1^n)$ 可持续查询加密预言机 $\text{Enc}_k(\cdot)$（记查询过的所有明文集合为 $\mathcal{Q}$），最终输出一个密文 $c$；
3. 令 $m := \text{Dec}_k(c)$，当且仅当 $m \neq \perp$ 且 $m \notin \mathcal{Q}$ 时实验输出 $1$.

- **(Definition 5.2)** 若对所有 PPT 敌手 $\mathcal{A}$ 都有 $\Pr[\text{Enc-Forge}_{\mathcal{A}, \Pi}(n) = 1] \leqslant \text{negl}(n)$，则称加密方案 $\Pi$ 是**不可伪造的(unforgeable)**.
- **(Definition 5.3)** 若私钥加密方案 $\Pi$ **既是 CCA-Secure 的，又是不可伪造的**，则称 $\Pi$ 是一个**认证加密(AE)方案**.
:::

第二种更加凝练的思路是用**单个“现实世界 vs 理想世界”不可区分实验**一举囊括机密性与完整性：

::: thm Definition: Authenticated Encryption Experiment $\text{PrivK}_{\mathcal{A}, \Pi}^\text{ae}(n)$

令 $\Pi = (\text{Gen}, \text{Enc}, \text{Dec})$ 是一个私钥加密方案，$\mathcal{A}$ 是一个 PPT 攻击者算法. 认证加密实验 $\text{PrivK}_{\mathcal{A}, \Pi}^\text{ae}(n)$ 定义如下：

1. 实验者运行 $k \leftarrow \text{Gen}(1^n)$ 生成密钥，并均匀随机选择比特 $b \leftarrow \{0, 1\}$.
2. 根据 $b$ 的取值，让 $\mathcal{A}(1^n)$ 访问不同的预言机：
   - 在**现实场景**（$b = 0$）中，敌手访问真实的加密预言机 $\text{Enc}_k(\cdot)$ 和真实的解密预言机 $\text{Dec}_k(\cdot)$；
   - 在**理想场景**（$b = 1$）中，加密预言机被替换为永远只加密等长全零串的**全零加密预言机** $\text{Enc}_k^0(m) := \text{Enc}_k(0^{|m|})$，而解密预言机被替换为永远只返回错误符号的**全拒绝预言机** $\text{Dec}_\perp(c) := \perp$.
   - 为排除平凡区分，禁止敌手把第一个预言机返回的密文原样喂给第二个预言机.
3. $\mathcal{A}$ 输出猜测比特 $b' \in \{0, 1\}$.
4. 若 $b' = b$ 则实验返回 $1$（称 $\mathcal{A}$ 获胜），否则返回 $0$.

:::

直观上，如果敌手连这两个世界都区分不开，那么：
- 在现实世界中敌手自行伪造的任何新密文送去解密都必然像 $\text{Dec}_\perp$ 一样返回 $\perp$（强完整性 + 解密预言机彻底作废）；
- 真实加密输出与全零串的加密输出不可区分（机密性）.

::: thm Definition 5.4: Single-Experiment AE Definition {#ae-def-2}
对于私钥加密方案 $\Pi$，若对所有 PPT 攻击者 $\mathcal{A}$，都存在可忽略函数 $\text{negl}(n)$ 使得对 $\forall\, n$，
$$\Pr[\text{PrivK}_{\mathcal{A}, \Pi}^\text{ae}(n) = 1] \leqslant \dfrac{1}{2} + \text{negl}(n),$$
则称 $\Pi$ 是认证加密方案.
:::

我们已给出认证加密的两个定义. 幸运的是，这些定义是等价的：

::: thm Theorem 5.5: Equivalence of AE's Two Definitions
私钥加密方案 $\Pi$ 满足 [Definition 5.3](#ae-def-1) 当且仅当它满足 [Definition 5.4](#ae-def-2).
:::

::: info 带关联数据的认证加密 (AEAD)
在真实网络协议（如 TLS、IPsec）中，数据包往往分为两部分：载荷正文 $m$ 需要**同时保密和防篡改**，而包头路由信息等元数据 $d$（称为**关联数据 Associated Data**）必须保持明文以便网络中间设备读取，但同样**必须防篡改（完整性保护）**. 支持将关联数据 $d$ 一并绑定认证的认证加密方案称为 **AEAD (Authenticated Encryption with Associated Data)**{.marker} 方案.
:::

### CCA 安全与认证加密的关系

由 Definition 5.3 立即可以看出：**任何认证加密（AE）方案必然是 CCA 安全的**；但反过来**不成立**——存在满足 CCA 安全却不满足不可伪造性（因而不是 AE）的私钥加密方案.

::: example collapse 满足 CCA 安全但不是认证加密的反例
设 $F$ 是分组长度为 $n$ 的[强伪随机置换](chapter3.md#sprp-def). 针对长度为 $n/2$ 的消息定义方案：
- $\text{Enc}_k(m)$：均匀选取 $r \leftarrow \{0,1\}^{n/2}$，输出 $c := F_k(m \| r) \in \{0,1\}^n$；
- $\text{Dec}_k(c)$：计算 $F_k^{-1}(c)$，解析其前 $n/2$ 比特为 $m$、后 $n/2$ 比特为 $r$，直接输出 $m$（从不报错 $\perp$）.

利用 $F$ 的强伪随机置换性质可以证明该方案是 **CCA-Secure** 的（敌手修改密文后再解密只会得到与原明文无关的随机前缀）；但由于**任意** $n$ 比特串都能被解密成某条合法明文而永不输出 $\perp$，敌手随手挑一个随机串就能以接近 $1$ 的概率赢得 Enc-Forge 实验，因此它完全不具备完整性，不是认证加密方案！
:::

尽管在个别极其特殊的场景（例如服务器借不可信用户之手向防篡改硬件令牌传输短期随机密钥 $k'$，哪怕用户伪造出无关随机密钥 $k''$ 也不会泄密）中仅需 CCA 安全即可，但在**几乎所有常规对称加密应用中，最佳实践都是无条件默认使用认证加密（AE/AEAD）**—— 何况我们目前也没有任何比构造 AE 更高效的纯 CCA 安全方案构造方法.

## 认证加密方案的构造

### 三种通用组合范式

虽然构造 CCA 安全的加密方案相对困难，但是构造 CPA 安全的方案相对轻松，有没有可能利用第三章构建的 CPA 安全的加密方案 $\Pi_E = (\text{Enc}, \text{Dec})$ 与第四章构造的强安全的消息认证码 $\Pi_M = (\text{Mac}, \text{Vrfy})$，把两者用两个**相互独立的密钥** $k_E, k_M \leftarrow \{0,1\}^n$ 组合起来不就能得到认证加密了吗？

直觉上共有三种最自然的组合顺序，但令人遗憾的是，前两种在通用组合意义下都是不安全的.

> 所谓“通用组合安全”，是指只要 $\Pi_E$ 满足 CPA 安全、$\Pi_M$ 满足强安全，**无论它们内部具体如何实现**，组合后的方案都必定是安全的 AE. 只有具备通用安全性的范式才能防止日后替换底层密码库实现时引入致命漏洞. 感兴趣的读者也可以学习[通用可组合安全](https://en.wikipedia.org/wiki/Universal_composability)的概念以进一步体会该思想.

1. **先加密并独立认证 (Encrypt-and-Authenticate, E&A)**（如 SSH 早期设计）：
   并行独立计算密文与明文的标签：
   $$c \leftarrow \text{Enc}_{k_E}(m), \qquad t \leftarrow \text{Mac}_{k_M}(m),$$
   发送 $\langle c, t \rangle$；接收方解密 $c$ 得到 $m$ 后验证 $\text{Vrfy}_{k_M}(m, t) \stackrel{?}{=} 1$.
   - **为什么不安全**：**安全的 MAC 完全不承诺保护输入消息的机密性**！极端情况下，一个把明文第 $1$ 比特原样附在标签开头的强安全 MAC 依然是强安全的，却直接泄露了明文比特；即便使用完全正常的标准组件，只要 $\Pi_M$ 是**确定性 MAC**（如 CBC-MAC、HMAC），对同一明文 $m$ 两次认证必然输出相同的标签 $t$，被动窃听者一眼就能看出两次发送了相同的明文，**直接破坏了 CPA 安全性**（甚至退化到连多消息 EAV 安全都不满足）.

2. **先认证后加密 (Authenticate-then-Encrypt, AtE)**（如早期 SSL / TLS 1.0–1.2 的 CBC 套件）：
   先对明文算标签，再把明文与标签拼在一起加密：
   $$t \leftarrow \text{Mac}_{k_M}(m), \qquad c \leftarrow \text{Enc}_{k_E}(m \| t),$$
   接收方先调用 $\tilde{m} := \text{Dec}_{k_E}(c)$，若解密本身报错（如填充错误）则返回错误；否则解析 $\tilde{m} = m \| t$ 并检查 $\text{Vrfy}_{k_M}(m, t) \stackrel{?}{=} 1$.
   - **为什么不安全**：反例正是第一节刚讲过的 **CBC 模式 + PKCS #7 填充**！由于 MAC 标签 $t$ 被包在了加密层里面，接收方必须先执行 CBC 解密并检查 PKCS #7 填充，然后才能拿到 $t$ 去验签. 只要攻击者能够区分“填充格式错误”与“填充正确但 MAC 验证失败”（哪怕协议强行规定两种错误返回完全相同的错误码，由于填充错误会立即终止，而填充正确时服务器还要多执行一次耗时的 MAC 计算，攻击者依然能通过微小响应延迟实施计时版 Padding-Oracle 攻击，如著名的 TLS Lucky 13 攻击），就能直接恢复 $m\|t$ 从而恢复明文并绕过认证.

3. **先加密后认证 (Encrypt-then-Authenticate, EtA)**{.marker}（如 IPsec ESP 与现代 AEAD 的核心范式）：
   先加密明文得到密文 $c$，然后直接对密文 $c$ 计算认证标签 $t$；接收方收到 $\langle c, t \rangle$ 后第一步先验证密文标签，一旦标签不合法就立即丢弃并返回 $\perp$，绝不触碰解密算法 $\text{Dec}_{k_E}$.

::: thm Construction 5.6: Encrypt-then-Authenticate (EtA) {#eta-cons}
设 $\Pi_E = (\text{Enc}, \text{Dec})$ 为私钥加密方案，$\Pi_M = (\text{Mac}, \text{Vrfy})$ 为消息认证码（均使用均匀随机的 $n$ 比特密钥）. 构造组合加密方案 $\Pi = (\text{Gen}', \text{Enc}', \text{Dec}')$ 如下：
- $\text{Gen}'(1^n)$：独立均匀随机选取 $k_E, k_M \leftarrow \{0,1\}^n$，输出密钥对 $(k_E, k_M)$.
- $\text{Enc}'_{k_E, k_M}(m)$：计算 $c \leftarrow \text{Enc}_{k_E}(m)$，再对密文计算 $t \leftarrow \text{Mac}_{k_M}(c)$，输出组合密文 $\langle c, t \rangle$.
- $\text{Dec}'_{k_E, k_M}(\langle c, t \rangle)$：首先检查 $\text{Vrfy}_{k_M}(c, t) \stackrel{?}{=} 1$：若不等于 $1$ 则立即输出 $\perp$；若等于 $1$ 则输出 $\text{Dec}_{k_E}(c)$.
:::

EtA 范式从根源上锁死了所有主动选择密文攻击的大门：因为强安全 MAC 保证了攻击者根本造不出任何未曾由加密预言机生成过的新合法对 $\langle c, t \rangle$，解密预言机面对一切篡改密文都会在最外层的 $\text{Vrfy}_{k_M}$ 处直接挡回 $\perp$，从而让解密预言机彻底沦为摆设！

::: thm Theorem 5.7: Encrypt-then-Authenticate Achieves Authenticated Encryption
若 $\Pi_E$ 是 CPA 安全的私钥加密方案，且 $\Pi_M$ 是**强安全的**消息认证码，则 [Construction 5.6](#eta-cons) 是一个认证加密（AE）方案.
:::

::: info 为什么这里要求 $\Pi_M$ 必须是“强安全” MAC？
假设 $\Pi_M$ 只满足普通安全而不满足强安全，即敌手可以为**已见过的消息**生成一个新的不同合法标签. 那么在 CCA 实验中，敌手收到挑战密文 $\langle c^*, t^* \rangle$ 后，可以为同一个 $c^*$ 伪造出另一个合法标签 $t' \neq t^*$，从而构造出 $\langle c^*, t' \rangle \neq \langle c^*, t^* \rangle$ 合法地绕过挑战密文禁令送进解密预言机，直接解出挑战明文 $m_b$. 因此 **$\Pi_M$ 的强不可伪造性在这里不可或缺**（幸运的是，由 [Proposition 4.4](chapter4.md#strong-mac-propo)，所有规范验证的确定性安全 MAC 都自动满足强安全）.
:::

::: proof collapse 定理之证明
我们要按 [Definition 5.3](#ae-def-1) 证明组合方案 $\Pi$ 既满足不可伪造性，又满足 IND-CCA.

任取在 $\text{PrivK}_{\mathcal{A}, \Pi}^\text{cca}(n)$ 中攻击 $\Pi$ 的 PPT 敌手 $\mathcal{A}$，设其至多向解密预言机发起 $q(n)$ 次查询. 称 $\mathcal{A}$ 提交给解密预言机的某个密文 $\langle c, t \rangle$ 是**新的(new)**，如果它既不是此前加密预言机返回过的响应，也不是挑战密文；称它是**合法的(valid)**，如果 $\text{Vrfy}_{k_M}(c, t) = 1$. 记事件 $\mathsf{ValidQuery}$ 为“$\mathcal{A}$ 在实验过程中至少向解密预言机提交过一次既新又合法的密文”.

**第一步：证明 $\Pr[\mathsf{ValidQuery}] \leqslant \text{negl}(n)$.**

构造在 $\text{Mac-sforge}$ 实验中攻击 $\Pi_M$ 的 PPT 敌手 $\mathcal{A}_M(1^n)$（拥有预言机 $\text{Mac}_{k_M}(\cdot)$）：
1. $\mathcal{A}_M$ 自行均匀生成加密密钥 $k_E \leftarrow \{0,1\}^n$，并随机猜测首次发生 $\mathsf{ValidQuery}$ 的解密查询序号 $i \leftarrow \{1, \ldots, q(n)\}$.
2. 运行 $\mathcal{A}(1^n)$：
   - 每当 $\mathcal{A}$ 请求加密 $m$（或提交挑战明文对 $m_0, m_1$，此时 $\mathcal{A}_M$ 随机选 $b \leftarrow \{0,1\}$ 加密 $m_b$）时，$\mathcal{A}_M$ 用已知的 $k_E$ 计算 $c \leftarrow \text{Enc}_{k_E}(m)$，查询自身的 MAC 预言机获得 $t \leftarrow \text{Mac}_{k_M}(c)$，将 $\langle c, t \rangle$ 返回给 $\mathcal{A}$ 并记录问答映射；
   - 每当 $\mathcal{A}$ 发起解密查询 $\langle c, t \rangle$ 时：若这恰好是第 $i$ 次解密查询，$\mathcal{A}_M$ 直接输出 $(c, t)$ 作为伪造并停机；否则，若 $\langle c, t \rangle$ 是此前某次加密查询 $m$ 的响应就直接返回 $m$，其余新密文一律直接返回 $\perp$（无需解密密钥也能模拟！）.

注意在事件 $\mathsf{ValidQuery}$ **首次发生之前**，$\mathcal{A}$ 提交的所有新密文确实全都是非法的，$\mathcal{A}_M$ 返回 $\perp$ 与真实实验的分布完全一致！因此 $\mathsf{ValidQuery}$ 发生的概率不变；一旦发生，只要 $\mathcal{A}_M$ 以 $1/q(n)$ 的概率猜中首次发生的序号 $i$，输出的 $(c, t)$ 就满足 $\text{Vrfy}_{k_M}(c, t) = 1$ 且从未作为 MAC 预言机问答对出现过，故：
$$\Pr[\text{Mac-sforge}_{\mathcal{A}_M, \Pi_M}(n) = 1] \geqslant \dfrac{\Pr[\mathsf{ValidQuery}]}{q(n)}.$$
由 $\Pi_M$ 的强安全性与 $q(n)$ 为多项式，立得 $\Pr[\mathsf{ValidQuery}]$ 是可忽略函数.

**第二步：导出不可伪造性.**

Enc-Forge 实验中的敌手（只有加密预言机）可视为 $\text{PrivK}^{cca}$ 敌手的受限特例，把其最终输出的伪造密文视作唯一一次解密查询，获胜要求该密文合法且解出新明文（必为新密文），从而获胜概率不超过 $\Pr[\mathsf{ValidQuery}] \leqslant \text{negl}(n)$.

**第三步：归约证明 CCA 安全性.**

由全概率公式：
$$\Pr[\text{PrivK}_{\mathcal{A}, \Pi}^\text{cca}(n) = 1] \leqslant \Pr[\mathsf{ValidQuery}] + \Pr[\text{PrivK}_{\mathcal{A}, \Pi}^\text{cca}(n) = 1 \wedge \overline{\mathsf{ValidQuery}}].$$
为界定后一项，构造在 $\text{PrivK}_{\mathcal{A}_E, \Pi_E}^\text{cpa}(n)$ 中仅用加密预言机 $\text{Enc}_{k_E}(\cdot)$ 攻击 $\Pi_E$ 的 CPA 敌手 $\mathcal{A}_E(1^n)$：
1. $\mathcal{A}_E$ 自行均匀生成认证密钥 $k_M \leftarrow \{0,1\}^n$，运行 $\mathcal{A}(1^n)$；
2. $\mathcal{A}$ 请求加密 $m$ 时，$\mathcal{A}_E$ 查询自身的 $\text{Enc}_{k_E}(m)$ 得到 $c$，用已知的 $k_M$ 计算 $t \leftarrow \text{Mac}_{k_M}(c)$ 并返回 $\langle c, t \rangle$；
3. $\mathcal{A}$ 请求解密 $\langle c, t \rangle$ 时，若它是此前加密查询 $m$ 的返回结果就返回 $m$，**否则一律直接返回 $\perp$**（完全不需要解密预言机！）；
4. 挑战阶段将 $\mathcal{A}$ 的 $(m_0, m_1)$ 转发给自身的 CPA 挑战者得到 $c^*$，附上 $t^* \leftarrow \text{Mac}_{k_M}(c^*)$ 交给 $\mathcal{A}$，最终原样输出 $\mathcal{A}$ 的猜测 $b'$.

只要 $\overline{\mathsf{ValidQuery}}$ 成立，$\mathcal{A}_E$ 对所有解密查询的模拟都与真实 CCA 实验完全同分布，故：
$$\Pr[\text{PrivK}_{\mathcal{A}, \Pi}^\text{cca}(n) = 1 \wedge \overline{\mathsf{ValidQuery}}] \leqslant \Pr[\text{PrivK}_{\mathcal{A}_E, \Pi_E}^\text{cpa}(n) = 1] \leqslant \dfrac{1}{2} + \text{negl}(n).$$
与第一步结论相加即证 $\Pi$ 是 CCA-Secure 的.
:::

::: danger 密码学基本铁律：不同原语实例必须使用独立密钥！
在 Construction 5.6 中要求加密密钥 $k_E$ 与认证密钥 $k_M$ **相互独立**{.marker-pink}绝非走形式！试看如果偷懒复用同一个密钥 $k_E = k_M = k$ 会发生什么灾难：

设 $F$ 是强伪随机置换（则 $F^{-1}$ 也是强伪随机置换）. 令 $\text{Enc}_k(m) := F_k(m \| r)$（$m, r \in \{0,1\}^{n/2}$，它是 CPA 甚至 CCA 安全的），令 $\text{Mac}_k(c) := F_k^{-1}(c)$（即 Construction 4.5，强安全的 MAC）. 如果用**同一个密钥 $k$** 执行 EtA，发出的组合密文竟然是：
$$\big\langle \text{Enc}_k(m),\, \text{Mac}_k(\text{Enc}_k(m)) \big\rangle = \big\langle F_k(m \| r),\, F_k^{-1}(F_k(m \| r)) \big\rangle = \big\langle F_k(m \| r),\, m \| r \big\rangle,$$
**明文 $m$ 直接在标签位置裸奔发了出去**！（读者不妨回头检查 Theorem 5.7 的证明：如果 $k_E = k_M$，$\mathcal{A}_M$ 就无法自行生成 $k_E$，$\mathcal{A}_E$ 也无法自行生成 $k_M$，两步归约会同时失效.）
:::

此外，将 EtA 扩展为支持关联数据 $d$ 的 **AEAD 方案**也极为自然：只需计算 $c \leftarrow \text{Enc}_{k_E}(m)$，再将关联数据与密文无歧义拼接后计算标签 $t \leftarrow \text{Mac}_{k_M}(d \| c)$，输出 $\langle c, t \rangle$ 即可.

### 标准化认证加密方案

最后简要介绍当今互联网与工业界最广泛部署的三大标准化 AE/AEAD 方案：

1. **GCM (Galois/Counter Mode)**：
   遵循 **Encrypt-then-Authenticate** 范式，底层由 [CTR 模式](chapter3.md#ctr-mode)加密与 [GMAC](chapter4.md#gmac-poly1305) 认证组合而成（最常见实例为 **AES-GCM**）. 与通用组合稍有不同的是，GCM 从单个主密钥派生认证子密钥并共享同一个 Nonce/$IV$（针对该特定代数结构有专门的安全性证明）.
   - **优势**：依托现代处理器上的 AES-NI 与无进位乘法硬件指令，速度极快且加解密与认证均可高度并行，支持在线流式处理与 AEAD.
   - **致命红线**：<strong class="marker-pink">绝对禁止 Nonce/$IV$ 重复</strong>！一旦在 GCM 中对两条消息重用了同一个 $IV$，不仅 CTR 密钥流重用会直接泄露两条明文的异或，更致命的是两条标签相减会直接暴露有限域方程从而解出 GMAC 的多项式哈希密钥 $k_h$，导致**机密性与完整性双双彻底崩溃**！
2. **CCM (Counter with CBC-MAC)**（常见于 Wi-Fi WPA2、蓝牙低功耗与物联网 Zigbee）：
   遵循 **Authenticate-then-Encrypt** 范式，用同一个分组密码和**单个密钥 $k$** 先算前置长度的 [CBC-MAC](chapter4.md#cbc-mac) 再用 CTR 模式一并加密（虽然通用 AtE 和单密钥不安全，但 CCM 通过精巧划分计数器输入域使两者输入绝不重叠，已被专门证明安全）.
   - **优缺点**：代码体积小，适合资源受限硬件；但每个明文分组需要做**两次**分组密码运算，CBC-MAC 部分无法并行，且因为要在首块写入消息总长度，**不支持事先未知长度的在线流式加密**.
3. **ChaCha20-Poly1305**（RFC 8439，广泛用于 TLS 1.3、QUIC、WireGuard、SSH）：
   遵循 **Encrypt-then-Authenticate** 范式，底层使用非同步模式的 ChaCha20 流密码加密，并用同一密钥和 Nonce 通过 ChaCha20 第 $0$ 块输出派生一次性 [Poly1305](chapter4.md#gmac-poly1305) 密钥对关联数据与密文做认证.
   - **优势**：纯软件位运算与模算术实现，无需专用硬件指令就能达到极高吞吐量，且天然具备恒定时间执行特性（免疫缓存计时侧信道攻击），是移动设备及无 AES 硬件加速平台上的首选方案.

## 安全通信会话 {#secure-sessions}

有了强大的认证加密方案 $\Pi = (\text{Enc}, \text{Dec})$，假设通信双方 $A$ 与 $B$ 共享了会话密钥 $k$，如果在一个持续收发多条消息的**通信会话(Communication Session)** 中，每当一方要发消息 $m$ 时只是简单地发送 $c \leftarrow \text{Enc}_k(m)$、收到 $\perp$ 就丢弃，整个会话真的就高枕无忧了吗？

答案是否定的！无状态的单包认证加密无法防御网络层攻击者在**多条合法密文之间**动手脚的四种典型会话级攻击：
- **重排攻击(Re-ordering Attack)**：$A$ 先发了 $c_1 = \text{Enc}_k(m_1)$ 后发了 $c_2 = \text{Enc}_k(m_2)$，攻击者在网络上调换两者到达顺序，导致 $B$ 先收到 $m_2$ 后收到 $m_1$；
- **重放攻击(Replay Attack)**：攻击者把之前截获的某条合法密文 $c$ 再次发给 $B$，导致 $B$ 将同一条消息重复执行两次；
- **丢包攻击(Message-Dropping Attack)**：攻击者静默吞掉中途的某条密文（虽然物理上无法阻止断网丢包，但我们希望接收方在收到后续消息时能**立刻检测到中间有消息丢失**）；
- **反射攻击(Reflection Attack)**：攻击者截获 $A$ 发往 $B$ 的密文 $c$，转头原样发回给 $A$！因为 $A$ 和 $B$ 共用同一个对称密钥 $k$，$A$ 解密验证完全通过，会误以为这是 $B$ 发给自己的消息！

好在只需在会话状态中引入**双向计数器**与**方向标识位**，就能一次性干净利落地化解上述全部四种攻击：
1. **初始化会话状态**：$A$ 与 $B$ 各自在本地维护两个计数器 $\mathsf{ctr}_{A,B} := 0$（记录 $A \to B$ 已发送/已接收的合法消息数）和 $\mathsf{ctr}_{B,A} := 0$（记录 $B \to A$ 的消息数），并约定一个方向比特 $b_{A,B} \in \{0,1\}$ 及其补集 $b_{B,A} := 1 - b_{A,B}$（例如按身份标识符字典序约定：$A < B$ 时令 $b_{A,B} = 0, b_{B,A} = 1$）.
2. **发送流程**（以 $A \to B$ 为例）：$A$ 要发送消息 $m$ 时，将方向位与当前计数值一并拼入明文加密：
   $$c \leftarrow \text{Enc}_k\big(b_{A,B} \,\|\, \mathsf{ctr}_{A,B} \,\|\, m\big),$$
   发送 $c$ 后立即将本地发送计数器加一：$\mathsf{ctr}_{A,B} \leftarrow \mathsf{ctr}_{A,B} + 1$.
3. **接收流程**（以 $B$ 接收为例）：$B$ 收到密文 $c$ 后调用 $\text{Dec}_k(c)$：若返回 $\perp$ 则直接拒绝；否则将明文解析为 $b \,\|\, \mathsf{ctr} \,\|\, m$，**仅当 $b = b_{A,B}$ 且 $\mathsf{ctr} = \mathsf{ctr}_{A,B}$ 时**才接受并输出 $m$，同时将本地接收计数器加一 $\mathsf{ctr}_{A,B} \leftarrow \mathsf{ctr}_{A,B} + 1$；任何不匹配的情况一律拒绝（并可终止会话告警）.

$B \to A$ 方向同理使用 $b_{B,A}$ 与 $\mathsf{ctr}_{B,A}$. 值得一提的是，若底层直接采用 Nonce-based AEAD 方案，甚至可以把 $b_{A,B} \| \mathsf{ctr}_{A,B}$ 直接兼作加密所需的绝不重复的 $\mathsf{nonce}$ 与关联数据，连传输随机 $IV$ 的开销都一并省去 —— 这正是现代 TLS 1.3 记录层协议的核心设计思想.
