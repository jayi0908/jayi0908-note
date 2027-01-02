---
title: "Chapter 4: Message Authentication Codes"
status: done
order: 4
tags: [密码学, 消息认证码, 数据完整性]
sidebar: true
collapsed: false
---

# Chapter 4: 消息认证码

在第三章中，我们重点探讨了如何利用私钥加密在开放信道上实现保密性，防止被动窃听者获知通信内容. 然而安全通信的内涵远不止保密——当面对能够主动在信道中注入伪造消息或篡改传输中数据的**主动攻击者(Active Adversary)**{.marker} 时，保证**消息完整性(Message Integrity)**{.marker}（或称**消息认证(Message Authentication)**{.marker}）往往具有同等甚至更高的重要性. 本章将讨论如何借助**消息认证码(Message Authentication Codes, MACs)**{.marker} 来检测一切伪造与篡改行为.

## 消息完整性

### 机密性与完整性

我们可以从两个典型的现实场景来理解消息完整性的独立需求：

1. **网上银行转账**：当银行收到一条“从用户账户向 $X$ 转账 $\$1000$”的请求时，必须确认两件事：一是请求是否**真实(authentic)**（确实由合法账户持有人发出，而非由 $X$ 冒充发送），二是请求在传输途中是否**未被篡改**（例如金额没有在网络传输时被从 $\$1000$ 改成 $\$10000$）. 需要注意的是，通信工程中的纠错码(Error-Correcting Codes)只能检测和纠正随机噪声引起的少量比特错误，面对能够精确挑选篡改位置的恶意攻击者毫无防御能力.
2. **Web Cookies 状态存储**：HTTP 协议本身是无状态的，网站服务器常把会话状态（如购物车中的商品及针对该用户的折扣价格）保存在客户端本地的 Cookie 中，每次请求时由浏览器回传给服务器. 显然，Cookie 的内容对用户而言**完全不是秘密**（用户本来就应该能看到商品和价格），但服务器必须防止用户自行修改本地 Cookie 来调低商品价格——这纯粹是一个**完整性**而非机密性的问题.

需要明确的是，密码学手段无法在物理层面上阻止攻击者向信道注入或修改比特流；我们真正要实现的安全目标是：**一旦消息被冒充或发生任何篡改，诚实接收方都能够以压倒性的概率将其检测出来并予以拒绝**.

### 加密不等于消息认证

一个非常普遍的误区是认为“既然加密已经把明文彻底隐藏成了看不懂的密文，攻击者自然不可能对加密消息做出有意义的篡改，因此加密自带完整性保护”. 这种直觉是**完全错误**的：**一般而言，加密不提供任何完整性保证**{.marker}. 事实上，我们在前两章见到的所有加密方案在面对篡改时都脆弱不堪：

- **基于流密码/伪随机掩码的加密**：这些方案的密文都是通过将明文与伪随机密钥流按位异或 $c = m \oplus y$ 得到的. 攻击者只需翻转密文中的第 $i$ 个比特，解密出的明文 $m'$ 就会**精确地翻转第 $i$ 个比特**，而其余所有比特保持不变. 例如转账金额若以二进制编码，翻转最低位会让金额变化 $1$，翻转第 $11$ 低位就会让金额剧烈变化 $1024$ —— 哪怕攻击者不知道原金额具体是多少，也能实施具有可预测偏移效应的恶意篡改. 值得一提的是，**就连具备信息论完善保密的 OTP 也完全无法防御这种单比特翻转篡改**，这足以说明机密性与完整性是两个正交的维度.
- **基于分组密码的加密**：在 ECB 模式中，修改第 $i$ 个密文块只会打乱第 $i$ 个明文块而不影响其他块，且攻击者可以随意**重排密文块顺序**或**截断尾部密文块**而不引发解密报错；在 [CBC 模式](chapter3.md#cbc-mode)中，由于第一块明文满足 $m_1 = F_k^{-1}(c_1) \oplus IV$，攻击者只要将传输中的初始化向量修改为 $IV' = IV \oplus \Delta$，就能**任意、精确地将第一块明文篡改为 $m_1 \oplus \Delta$**，而后续所有明文块 $m_2, \ldots, m_\ell$ 丝毫不受影响（下一章我们将看到这一特性还会引出极具破坏力的 Padding-Oracle 攻击）.
- **缺乏合法性校验**：此前介绍的所有加密方案中，任意长度合规的随机比特串都是合法密文，都会被 $\text{Dec}_k$ 解密成某条明文而不会报错 $\perp$，攻击者甚至只需随手发一串随机比特就能成功“冒充”发送方发出一条消息.

## 消息认证码的定义

### MAC 的语法

为了在共享对称密钥的前提下解决消息完整性问题，发送方在发送消息 $m$ 时需要利用密钥 $k$ 计算出一个附带的认证**标签(Tag)** $t$，并将 $(m, t)$ 一并发送给接收方；接收方再用同一密钥 $k$ 检验标签 $t$ 与消息 $m$ 是否匹配.

::: thm Definition 4.1: Message Authentication Code {#mac-def}
一个**消息认证码(MAC)** $\Pi$ 是由三个 PPT 算法组成的元组 $(\text{Gen}, \text{Mac}, \text{Vrfy})$：

1. **密钥生成算法** $\text{Gen}$：输入安全参数 $1^n$，输出密钥 $k$（满足 $|k| \geqslant n$），记为 $k \leftarrow \text{Gen}(1^n)$.
2. **标签生成算法** $\text{Mac}$：输入密钥 $k$ 和消息 $m \in \{0,1\}^*$，输出标签 $t \leftarrow \text{Mac}_k(m)$（该算法允许是随机化的）.
3. **验证算法** $\text{Vrfy}$：输入密钥 $k$、消息 $m$ 和标签 $t$，确定性地输出一个比特 $b := \text{Vrfy}_k(m, t)$，其中 $b = 1$ 表示**合法(valid)**，$b = 0$ 表示**非法(invalid)**.

方案必须满足如下**正确性**要求：对任意 $n$、任意 $k \leftarrow \text{Gen}(1^n)$ 以及任意消息 $m \in \{0,1\}^*$，都有
$$\text{Vrfy}_k(m, \text{Mac}_k(m)) = 1.$$
若存在函数 $\ell(n)$ 使得 $\text{Mac}_k$ 仅对长度为 $\ell(n)$ 的消息 $m \in \{0,1\}^{\ell(n)}$ 有定义，则称 $\Pi$ 为消息长度为 $\ell(n)$ 的**定长 MAC(fixed-length MAC)**.
:::

当标签生成算法 $\text{Mac}$ 是**确定性**算法时，最自然的验证方式就是由接收方重新计算一遍 $\tilde{t} := \text{Mac}_k(m)$ 并直接检查是否有 $\tilde{t} = t$，这种方式称为**规范验证(Canonical Verification)**{.marker}. 尽管如此，显式区分 $\text{Mac}$ 与 $\text{Vrfy}$ 两个算法依然非常重要，既能统一涵盖随机化 MAC，也能清晰区分“发送方生成认证”与“接收方校验真伪”的语义.

### MAC 的安全性定义

直观上，一个安全的 MAC 应当保证：任何高效攻击者都无法在不知道密钥 $k$ 的情况下，为任何**未经诚实方认证过的新消息**伪造出一个能通过验证的标签.

按照[形式化原则](chapter1.md#sec-def)，要精确定义何为安全的 MAC，我们需要确定威胁模型与安全保证：
- **威胁模型（自适应选择消息攻击）**：在现实中，攻击者不仅能观察诚实方发出的多组 $(m_i, t_i)$，还往往能直接或间接地影响诚实方去对特定消息做认证. 因此我们赋予敌手访问 **MAC 预言机** $\text{Mac}_k(\cdot)$ 的能力：敌手可以自适应地提交任意消息 $m$ 并获取对应标签 $t \leftarrow \text{Mac}_k(m)$.
- **安全保证（存在性不可伪造）**：只要敌手最终输出了一对 $(m, t)$，满足 $m$ 从未被提交给预言机查询过，且 $\text{Vrfy}_k(m, t) = 1$（哪怕 $m$ 是一串看似毫无实际语义的乱码），就算敌手成功攻破了方案.

::: thm Definition: Message Authentication Experiment $\text{Mac-forge}_{\mathcal{A}, \Pi}(n)$
令 $\Pi = (\text{Gen}, \text{Mac}, \text{Vrfy})$ 是一个消息认证码，$\mathcal{A}$ 是一个 PPT 攻击者算法. 消息认证实验 $\text{Mac-forge}_{\mathcal{A}, \Pi}(n)$ 定义如下：

1. 实验者运行 $k \leftarrow \text{Gen}(1^n)$ 生成密钥.
2. 攻击者 $\mathcal{A}(1^n)$ 可持续查询预言机 $\text{Mac}_k(\cdot)$，最终输出一对 $(m, t)$. 记 $\mathcal{Q}$ 为 $\mathcal{A}$ 向预言机查询过的所有消息构成的集合.
3. 若同时满足 $\text{Vrfy}_k(m, t) = 1$ 且 $m \notin \mathcal{Q}$，则称敌手伪造成功，实验输出 $1$；否则输出 $0$.
:::

::: thm Definition 4.2: EUF-CMA Security for MACs {#mac-sec-def}
对于消息认证码 $\Pi = (\text{Gen}, \text{Mac}, \text{Vrfy})$，若对所有 PPT 攻击者 $\mathcal{A}$，都存在可忽略函数 $\text{negl}(n)$ 使得对 $\forall\, n$，
$$\Pr[\text{Mac-forge}_{\mathcal{A}, \Pi}(n) = 1] \leqslant \text{negl}(n),$$
则称 $\Pi$ 在**自适应选择消息攻击下存在性不可伪造(Existentially Unforgeable under an Adaptive Chosen-Message Attack, EUF-CMA)**{.marker}，或简称为**安全的 MAC**.
:::

::: info collapse 为什么安全定义要设得如此之强？
初看之下，“允许敌手认证任意挑选的消息”和“只要伪造出任意一条无意义新消息就算攻破”似乎苛刻得有些脱离实际. 但关键在于：**什么才算“有意义的消息”完全取决于具体上层应用**——有的系统认证英文文本，有的认证数据库记录或二进制字节流，甚至有些身份认证协议本身就会对任意随机挑战串进行签名/认证. 将安全性定义在最严苛、与业务语义彻底解耦的标准之上，才能保证一个安全的 MAC 可以作为通用密码学组件放心地嵌入任何上层协议中.
:::

### 重放攻击、强不可伪造性与侧信道考量

围绕上述基础安全定义，还有三个在理论与工程中都非常重要的延伸问题：

1. **重放攻击(Replay Attacks)**{.marker}：Definition 4.2 明确要求伪造消息满足 $m \notin \mathcal{Q}$，这意味着 **MAC 本身无法防御重放攻击**——如果 Alice 向银行发送了带有合法标签的“向 Bob 转账 $\$1000$”报文 $(m, t)$，Bob 完全可以截获并原封不动地将 $(m, t)$ 向银行重发十次；由于 $\text{Vrfy}_k$ 是无状态的确定性算法，每次验证都会输出 $1$！之所以不把抗重放放进 MAC 的底层定义，是因为重放报文是否合法同样取决于上层应用语义，无状态算法本身在数学上也不可能区分首次接收与重复接收. 实践中通常由上层协议通过维护**序列号/计数器(Sequence Numbers)**（要求双方保持状态同步）或将**时间戳(Timestamps)** 拼入待认证消息 $m \| T$（要求双方时钟近似同步，且仍需防范可接受时钟偏差窗口内的快速重放）来抵御重放，这正是银行 App、支付系统校验时间（或要求手机时间与服务器同步）的核心原因之一，细节我们将在[后面](chapter5.md#secure-sessions)进一步讨论.

2. **强不可伪造性(Strong Unforgeability)**{.marker}：标准定义阻止了敌手为**新消息** $m \notin \mathcal{Q}$ 生成合法标签，但并未阻止敌手为某条**已经查询过的旧消息** $m_i \in \mathcal{Q}$（假设预言机当时返回的标签为 $t_i$）生成另一个**不同的新合法标签** $t_i' \neq t_i$（当 $\text{Mac}$ 是随机化算法时，同一消息可能对应多个合法标签）. 在第五章用 MAC 组合构造认证加密方案时，我们就必须排除这种可能性.
   为此定义修改后的实验 $\text{Mac-sforge}_{\mathcal{A}, \Pi}(n)$：令集合 $\mathcal{Q}$ 记录所有查询与响应组成的**消息-标签对** $(m_i, t_i)$，敌手输出 $(m, t)$ 获胜当且仅当 $\text{Vrfy}_k(m, t) = 1$ 且 $(m, t) \notin \mathcal{Q}$.

::: thm Definition 4.3: Strongly Secure MAC {#strong-mac-def}
若对所有 PPT 攻击者 $\mathcal{A}$，存在可忽略函数 $\text{negl}(n)$ 使得对 $\forall\, n$，
$$\Pr[\text{Mac-sforge}_{\mathcal{A}, \Pi}(n) = 1] \leqslant \text{negl}(n),$$
则称消息认证码 $\Pi$ 是**强安全的(strongly secure)**.
:::

::: thm Proposition 4.4: Canonical Verification implies Strong Security {#strong-mac-propo}
若确定性消息认证码 $\Pi = (\text{Gen}, \text{Mac}, \text{Vrfy})$ 是安全的（满足 Definition 4.2），且采用规范验证，则 $\Pi$ 必然也是强安全的.
:::

原因一目了然：采用规范验证的确定性 MAC 对每条消息 $m$ 都只有**唯一**的合法标签 $\text{Mac}_k(m)$，不可能对已查询过的消息 $m_i$ 找出第二个合法标签 $t_i' \neq t_i$.

3. **验证预言机与计时侧信道攻击(Timing Attacks)**：现实中的攻击者除了诱使发送方生成标签外，往往还能不断向接收方投递伪造的 $(m, t)$ 并观察接收方是接受还是拒绝，相当于拥有一个**验证预言机** $\text{Vrfy}_k(\cdot, \cdot)$. 在理论上可以证明，对于所有采用规范验证的确定性安全 MAC 以及所有强安全 MAC，额外向敌手开放验证预言机并不会改变其安全性.
   然而在工程实现中，我们的抽象模型只假设敌手能看到预言机的 $0/1$ 输出，却忽略了**执行耗时**这一侧信道！假设规范验证在比对本地算出的真实标签 $t' = \text{Mac}_k(m)$ 与收到的标签 $t$ 时，直接调用了类似 C 语言 `strncmp` 的**逐字节短路比较函数**（一旦遇到第一个不相等的字节就立刻返回 $0$）：
   - 攻击者想要伪造目标消息 $m$ 的 $16$ 字节标签，可以先固定前 $0$ 个字节，枚举第 $1$ 个字节的 $256$ 种取值 `0x00`–`0xFF`（后续字节全填 `0x00`）依次发给接收方验证；
   - 虽然这 $256$ 次大概率全都会被拒绝，但**唯独第 $1$ 字节猜对的那一个候选标签**会进入第 $2$ 字节的比较，导致拒绝耗时比其余 $255$ 个略微长一点点！
   - 锁定第 $1$ 字节后如法炮制逐字节推进，原本需要 $2^{128}$ 次尝试才能撞中的 $16$ 字节标签，现在最多只需 $16 \times 256 = 4096$ 次验证查询就能被完整还原！（历史上 Xbox 360 的固件更新 MAC 校验正是因为每多匹配一字节耗时增加约 $2.2\,\text{ms}$，被黑客利用该计时攻击成功加载了未授权代码.）

::: warning 工程实现铁律
实现 MAC 的标签比对时，必须使用**与数据内容无关的恒定时间(Constant-Time)字符串比较**{.marker-amber}（例如将所有字节异或结果按位或累加后再判断是否为零），绝不能提前短路返回！
:::

## 基于伪随机函数构造安全 MAC

### 定长消息 MAC

伪随机函数是构造消息认证码的自然工具：如果将消息 $m$ 的标签直接定义为 $t := F_k(m)$，那么攻击者想要伪造一条新消息 $m \notin \mathcal{Q}$ 的标签，就等价于要在从未查询过的新输入点上猜中伪随机函数的输出值 —— 对于输出长度为 $n$ 的真随机函数而言，盲猜命中的概率只有 $2^{-n}$，因此对 PRF 而言也只能是可忽略的.

::: thm Construction 4.5: Fixed-Length MAC from any PRF {#prf-mac}
令 $F$ 为保长的伪随机函数，构造针对长度为 $n$ 的消息的定长消息认证码 $\Pi = (\text{Mac}, \text{Vrfy})$（密钥 $k \leftarrow \{0,1\}^n$）：
- $\text{Mac}_k(m)$：对消息 $m \in \{0,1\}^n$，输出标签 $t := F_k(m)$.
- $\text{Vrfy}_k(m, t)$：采用规范验证，当且仅当 $t = F_k(m)$ 时输出 $1$，否则输出 $0$.
:::

::: thm Theorem 4.6: Construction 4.5 is a Secure Fixed-Length MAC
若 $F$ 是伪随机函数，则 [Construction 4.5](#prf-mac) 是针对长度为 $n$ 的消息的安全定长 MAC（且由 Proposition 4.4 自动是强安全的）.
:::

::: proof collapse 定理之证明
继续套用第三章总结的 PRF 两步证明模板. 设 $\widetilde{\Pi} = (\widetilde{\text{Gen}}, \widetilde{\text{Mac}}, \widetilde{\text{Vrfy}})$ 为把 $F_k$ 替换为真随机函数 $f \leftarrow \text{Func}_n$ 后的理想 MAC 方案，任取 PPT 敌手 $\mathcal{A}$.

1. **计算归约步**：构造访问预言机 $\mathcal{O}: \{0,1\}^n \to \{0,1\}^n$ 的 PPT 区分器 $D(1^n)$：运行 $\mathcal{A}(1^n)$，每当 $\mathcal{A}$ 查询消息 $m$ 的标签时，$D$ 直接返回 $\mathcal{O}(m)$ 并记录查询集合 $\mathcal{Q}$；最后当 $\mathcal{A}$ 输出伪造 $(m, t)$ 时，$D$ 查询 $t' := \mathcal{O}(m)$，若 $m \notin \mathcal{Q}$ 且 $t' = t$ 则输出 $1$，否则输出 $0$.
   显然 $\mathcal{O} = F_k$ 时 $D$ 输出 $1$ 的概率恰为 $\Pr[\text{Mac-forge}_{\mathcal{A}, \Pi}(n) = 1]$，而 $\mathcal{O} = f$ 时恰为 $\Pr[\text{Mac-forge}_{\mathcal{A}, \widetilde{\Pi}}(n) = 1]$. 由 $F$ 的伪随机性可知：
   $$\left|\Pr[\text{Mac-forge}_{\mathcal{A}, \Pi}(n) = 1] - \Pr[\text{Mac-forge}_{\mathcal{A}, \widetilde{\Pi}}(n) = 1]\right| \leqslant \text{negl}(n).$$
2. **信息论分析步**：在 $\widetilde{\Pi}$ 中，无论 $\mathcal{A}$ 之前查询了集合 $\mathcal{Q}$ 中的多少条消息，对于任何未查询过的新消息 $m \notin \mathcal{Q}$，真随机函数的值 $f(m)$ 在 $\{0,1\}^n$ 上依然完全独立且均匀分布，故 $\mathcal{A}$ 输出的 $t$ 恰好等于 $f(m)$ 的概率至多为 $2^{-n}$，即
   $$\Pr[\text{Mac-forge}_{\mathcal{A}, \widetilde{\Pi}}(n) = 1] \leqslant 2^{-n}.$$

两式相加即得 $\Pr[\text{Mac-forge}_{\mathcal{A}, \Pi}(n) = 1] \leqslant 2^{-n} + \text{negl}(n)$，得证.
:::

### MAC 的定义域扩展

Construction 4.5 只能认证长度为 $n$（如 $128$ 比特）的短消息. 如何利用一个仅支持 $n$ 比特输入的定长安全 MAC $\Pi' = (\text{Mac}', \text{Vrfy}')$，通过通用的**定义域扩展(Domain Extension)** 构造出支持任意长度消息的安全 MAC $\Pi$？我们可以顺着“提出朴素想法 $\to$ 发现典型攻击 $\to$ 针对性打补丁”的脉络一步步推导出正确构造：

1. **尝试一（逐块独立认证）**：将消息切分为 $d$ 个块 $m_1, \ldots, m_d$，对每块计算 $t_i := \text{Mac}'_k(m_i)$ 并输出 $\langle t_1, \ldots, t_d \rangle$.
   - **漏洞——块重排攻击(Block Re-ordering)**：拿到 $(m_1, m_2)$（$m_1 \neq m_2$）的合法标签 $\langle t_1, t_2 \rangle$ 后，攻击者直接输出新消息 $(m_2, m_1)$ 与标签 $\langle t_2, t_1 \rangle$ 即可通过验证！
2. **尝试二（绑定块序号）**：认证每个块时拼上它的位置索引 $i$，即 $t_i := \text{Mac}'_k(i \| m_i)$.
   - **漏洞——截断攻击(Truncation)**：拿到 $(m_1, m_2)$ 的标签 $\langle t_1, t_2 \rangle$ 后，攻击者直接丢弃最后一块，输出缩短后的新消息 $m_1$ 与标签 $\langle t_1 \rangle$ 依然能通过验证！
3. **尝试三（同时绑定消息总长度与块序号）**：在每个块中都拼入消息的总比特长度 $\ell$，即 $t_i := \text{Mac}'_k(\ell \| i \| m_i)$（注：若把总长度单独作为一个额外块来认证，依然挡不住与同长度消息之间的拼凑）.
   - **漏洞——混合匹配攻击(Mix-and-Match)**：攻击者先请求两条等长消息 $m = (m_1, m_2)$ 与 $m' = (m_1', m_2')$ 的标签 $\langle t_1, t_2 \rangle$ 和 $\langle t_1', t_2' \rangle$，然后把两者的块交叉拼成新消息 $(m_1, m_2')$ 及标签 $\langle t_1, t_2' \rangle$，其中第一块与第二块各自的序号和总长度全都吻合，验证照样通过！
4. **最终方案（引入随机消息标识符）**：每次认证一条消息时，额外均匀抽取一个新鲜的随机数 $r \leftarrow \{0,1\}^{n/4}$ 作为本次认证专属的**消息标识符(message identifier)** 并拼入该消息的**每一个块**中，从而彻底阻止跨消息拼凑：

::: thm Construction 4.7: Arbitrary-Length MAC from Fixed-Length MAC
令 $\Pi' = (\text{Mac}', \text{Vrfy}')$ 为支持 $n$ 比特输入的定长 MAC，构造支持长度 $0 < \ell < 2^{n/4}$ 的任意消息的 MAC $\Pi = (\text{Mac}, \text{Vrfy})$：
- $\text{Mac}_k(m)$：将长度为 $\ell$ 的消息 $m$ 按每块 $n/4$ 比特切分为 $d$ 个块 $m_1, \ldots, m_d$（末尾块不足 $n/4$ 比特时补 $0$）. 均匀随机选择 $r \leftarrow \{0,1\}^{n/4}$，对每个 $i = 1, \ldots, d$ 计算
  $$t_i \leftarrow \text{Mac}'_k(r \| \ell \| i \| m_i)$$
  （其中 $\ell$ 和 $i$ 均编码为 $n/4$ 比特串，拼接后总长度恰为 $n$ 比特），输出标签 $t := \langle r, t_1, \ldots, t_d \rangle$.
- $\text{Vrfy}_k(m, t)$：对非空且长度 $\ell < 2^{n/4}$ 的消息 $m$ 同样切分为 $d$ 个块 $m_1, \ldots, m_d$，解析 $t = \langle r, t_1, \ldots, t_{d'} \rangle$；当且仅当 $d' = d$ 且对所有 $1 \leqslant i \leqslant d$ 都有 $\text{Vrfy}'_k(r \| \ell \| i \| m_i, t_i) = 1$ 时输出 $1$，否则输出 $0$.
:::

::: thm Theorem 4.8: Security of Construction 4.7
若 $\Pi'$ 是针对 $n$ 比特消息的安全定长 MAC，则 Construction 4.7 是安全的变长 MAC.
:::

::: proof collapse 定理之证明
任取 PPT 敌手 $\mathcal{A}$，设其最多向 $\text{Mac}_k(\cdot)$ 查询 $q(n)$ 次，第 $j$ 次查询消息为 $m^{(j)}$（长度 $\ell_j$），预言机为其选取的随机标识符为 $r_j$；设 $\mathcal{A}$ 最终输出的伪造为 $\big(m, t = \langle r, t_1, \ldots, t_d \rangle\big)$（其中 $|m| = \ell$）. 定义两个事件：
- $\mathsf{repeat}$：预言机在某两次不同查询中抽到了相同的随机标识符（即存在 $i \neq j$ 使 $r_i = r_j$）；
- $\mathsf{NewBlock}$：在 $\mathcal{A}$ 最终输出对应的各个分块 $r \| \ell \| i \| m_i$（$1 \leqslant i \leqslant d$）中，**至少有一个分块**此前从未被底层 $\text{Mac}'_k$ 认证过.

将获胜事件按全概率拆分为三项：
$$\begin{aligned}
\Pr[\text{Mac-forge}_{\mathcal{A}, \Pi}(n) = 1]
&\leqslant \Pr[\mathsf{repeat}] + \Pr[\text{Mac-forge}_{\mathcal{A}, \Pi}(n) = 1 \wedge \mathsf{NewBlock}] \\
&\quad + \Pr[\text{Mac-forge}_{\mathcal{A}, \Pi}(n) = 1 \wedge \overline{\mathsf{repeat}} \wedge \overline{\mathsf{NewBlock}}].
\end{aligned}$$

1. **第一项**：由附录[生日界（Lemma A.15）](appendix.md#birthday-bound)可知 $\Pr[\mathsf{repeat}] \leqslant \dfrac{q(n)^2}{2^{n/4+1}} < \dfrac{q(n)^2}{2^{n/4}}$，可忽略.
2. **第三项严格等于 $0$**（证明的核心）：假设 $\text{Mac-forge}_{\mathcal{A}, \Pi}(n) = 1$ 且 $\mathsf{repeat}$ 未发生，我们来说明 $\mathsf{NewBlock}$ **必然发生**.
   - 若 $r \notin \{r_1, \ldots, r_q\}$，那么所有带前缀 $r$ 的分块显然全都是新的，$\mathsf{NewBlock}$ 发生；
   - 若 $r \in \{r_1, \ldots, r_q\}$，因 $\mathsf{repeat}$ 未发生，只存在**唯一**的查询下标 $j$ 满足 $r = r_j$，故前缀为 $r$ 的已认证分块只可能来自第 $j$ 次查询 $m^{(j)}$. 若 $\ell \neq \ell_j$，则第二段长度字段不同，$r \| \ell \| 1 \| m_1$ 必为新块；若 $\ell = \ell_j$，由于伪造成功要求 $m \neq m^{(j)}$ 且两者等长，必存在某个块下标 $i$ 使得 $m_i \neq m_i^{(j)}$，由于块序号 $i$ 被焊死在第三段位置上，块 $r \| \ell \| i \| m_i$ 绝不可能在第 $j$ 次查询中被认证过，$\mathsf{NewBlock}$ 依然发生！
3. **第二项归约到底层 $\Pi'$**：构造攻击定长 $\Pi'$ 的 PPT 敌手 $\mathcal{A}'$，它运行 $\mathcal{A}$ 并通过调用自身的 $\text{Mac}'_k(\cdot)$ 预言机模拟 $\text{Mac}_k(\cdot)$，同时记录所有喂给 $\text{Mac}'_k$ 的 $n$ 比特分块；当 $\mathcal{A}$ 输出伪造且 $\mathsf{NewBlock}$ 发生时，$\mathcal{A}'$ 找出第一个未曾查询过的分块 $r \| \ell \| i \| m_i$ 并输出 $(r \| \ell \| i \| m_i, t_i)$. 只要 $\mathcal{A}$ 获胜且 $\mathsf{NewBlock}$ 发生，所有块标签均合法，故 $\mathcal{A}'$ 必定成功伪造 $\Pi'$：
   $$\Pr[\text{Mac-forge}_{\mathcal{A}', \Pi'}(n) = 1] \geqslant \Pr[\text{Mac-forge}_{\mathcal{A}, \Pi}(n) = 1 \wedge \mathsf{NewBlock}].$$
   由 $\Pi'$ 的安全性知该项同样可忽略. 三项合并即证定理.

:::

## CBC-MAC

Construction 4.7 虽然在理论上证明了“有定长 PRF 就有变长 MAC”，但效率实在太低：认证长度为 $dn$ 的消息需要调用 $4d$ 次底层分组密码，生成的标签长度更是超过了 $4dn$（比消息本身还长 $4$ 倍！）. 下面介绍实践中最早被标准化的高效分组密码消息认证码——**CBC-MAC**，它认证 $dn$ 比特消息只需 $d$ 次分组密码调用，且标签长度恒为紧凑的 $n$ 比特.

### 基本构造与变长扩展

我们先给出**仅适用于固定长度消息**的基本 CBC-MAC 构造：

<BasicCbcMacDiagram />

::: thm Construction 4.9: Basic CBC-MAC (Fixed-Length Messages) {#basic-cbc-mac}
令 $F$ 为保长伪随机函数，固定多项式长度函数 $\ell(n) > 0$. 针对固定长度 $\ell(n) \cdot n$ 的消息构造基本 CBC-MAC 如下：
- $\text{Mac}_k(m)$：将长度为 $\ell \cdot n$（简记 $\ell = \ell(n)$）的消息切分为 $m = (m_1, \ldots, m_\ell)$，其中 $|m_i| = n$. 令 $t_0 := 0^n$，对 $i = 1, \ldots, \ell$ 依次计算
  $$t_i := F_k(t_{i-1} \oplus m_i),$$
  最终**仅输出最后一个分组 $t_\ell$** 作为标签.
- $\text{Vrfy}_k(m, t)$：若 $|m| \neq \ell(n) \cdot n$ 则直接输出 $0$；否则采用规范验证，当且仅当 $t = \text{Mac}_k(m)$ 时输出 $1$.
:::

::: thm Theorem 4.10: Security of Basic CBC-MAC
对任意多项式 $\ell(n) > 0$，若 $F$ 是伪随机函数，则 [Construction 4.9](#basic-cbc-mac) 是针对长度为 $\ell(n) \cdot n$ 的消息的安全定长 MAC.
:::

::: info collapse CBC-MAC 和 CBC 加密模式的区别
初学者极易把 CBC-MAC 与第三章的 [CBC 加密模式](chapter3.md#cbc-mode)混为一谈（不少密码库甚至直接用同一个底层 `CBC` 函数实现），但两者有**两处生死攸关的差异**，改错任何一处都会让 MAC 瞬间崩溃：

1. **固定 $IV = 0^n$ vs 随机 $IV$**：CBC 加密**必须**使用随机 $IV$ 才能保证 CPA 安全；相反，CBC-MAC **必须固定 $t_0 = 0^n$（不使用随机 $IV$）**！倘若给 CBC-MAC 加上随机 $IV$ 并把标签设为 $\langle IV, t_\ell \rangle$，攻击者只要查询单块消息 $m_1$ 拿到合法标签 $\langle IV, t \rangle$（其中 $t = F_k(IV \oplus m_1)$），就可以任选 $IV' \neq IV$，令新消息 $m_1' := IV' \oplus IV \oplus m_1 \neq m_1$，直接输出 $\langle IV', t \rangle$ 完成伪造（因为 $F_k(IV' \oplus m_1') = F_k(IV \oplus m_1) = t$）！
2. **仅输出末尾块 $t_\ell$ vs 输出所有中间块**：CBC 加密必须把所有密文块 $c_1, \ldots, c_\ell$ 全部输出才能解密；而 CBC-MAC **只能输出最终块 $t_\ell$**，一旦泄漏全部中间块 $\{t_i\}$ 同样会导致伪造攻击.

此外还要特别警惕：**基本 CBC-MAC 直接用于不同长度的消息时是完全不安全的**！

::: example 为什么基本 CBC-MAC 不能直接认证变长消息？（长度扩展伪造）
假设通信双方直接用不限块数的基本 CBC-MAC 认证变长消息. 攻击者只需发起两次单块查询：
1. 查询任意单块消息 $m_1 \in \{0,1\}^n$，获得标签 $t_1 = F_k(m_1)$；
2. 查询单块消息 $m_2 \in \{0,1\}^n$（或者甚至不用第二次查询，直接复用 $m_1$！），获得标签 $t_2 = F_k(m_2)$.

随后攻击者构造未曾查询过的双块新消息 $m^* := (m_1,\, t_1 \oplus m_2)$，直接输出 $t_2$ 作为其标签！验证时接收方计算：
$$t_1^* = F_k(m_1) = t_1, \qquad t_2^* = F_k\big(t_1^* \oplus (t_1 \oplus m_2)\big) = F_k(m_2) = t_2,$$
伪造命中概率高达 $100\%$！
:::

要将基本 CBC-MAC 安全地改造为支持任意长度消息（设为 $n$ 的整数倍，非整数倍可先补齐）的 MAC，主要有两种可证明安全的方法：

1. **在消息开头前置消息长度(Prepend Length)**：先把消息长度 $|m|$ 编码为一个 $n$ 比特分组放在**最前面**，再对拼好的 $(\langle |m| \rangle, m_1, \ldots, m_\ell)$ 计算基本 CBC-MAC（注意：如果把 $|m|$ 附加在消息**末尾**则是无效的，依然会被上面的拼接思路攻破！）.

<LengthCbcMacDiagram />

2. **用第二个独立密钥加密末尾标签(Encrypted CBC-MAC / EMAC)**：密钥生成算法选取两个独立密钥 $(k_1, k_2)$，先用 $k_1$ 对 $m$ 计算基本 CBC-MAC 得到 $t$，最终输出 $\hat{t} := F_{k_2}(t)$（也可以只存单密钥 $k$ 并派生 $k_1 := F_k(\langle 1 \rangle), k_2 := F_k(\langle 2 \rangle)$）. 这种方法最大的优势是**在开始流式计算标签时无需预先知道消息总长度**，不过代价是需要初始化两个不同的分组密码密钥（在衍生标准 CMAC 中通过子密钥异或技术进一步优化成了单密钥）.

### 安全性证明（无前缀集合上的 PRF）

> 本小节对应教材带星号的 4.4.2 节，证明较为硬核，只关心结论的话掌握“无前缀编码 + CBC 即为 PRF”即可.

定长 CBC-MAC（Theorem 4.10）与前置长度 CBC-MAC 的安全性，其实都可以统一归结为一个更深刻的性质：**只要查询集合是无前缀的(prefix-free)，$\text{CBC}_k$ 本身就是一个变长输入的伪随机函数**！

对非空分组序列 $(x_1, \ldots, x_\ell) \in (\{0,1\}^n)^+$，定义
$$\text{CBC}_k(x_1, \ldots, x_\ell) := F_k\Big(F_k\big(\cdots F_k(F_k(x_1) \oplus x_2) \oplus \cdots\big) \oplus x_\ell\Big).$$
称字符串集合 $P \subset (\{0,1\}^n)^+$ 是**无前缀的(prefix-free)**{.marker}，如果 $P$ 不含空串，且 $P$ 中没有任何一个串 $X$ 是另一个不同串 $X' \in P$ 的前缀.

::: thm Theorem 4.11 & 4.12: CBC is a Prefix-Free PRF
- **(Theorem 4.11)** 若 $F$ 是伪随机函数，则对于任何仅在**无前缀输入集合**上发起查询的 PPT 区分器 $D$，存在可忽略函数 $\text{negl}(n)$ 使得
  $$\left|\Pr\left[D^{\text{CBC}_k(\cdot)}(1^n) = 1\right] - \Pr\left[D^{f(\cdot)}(1^n) = 1\right]\right| \leqslant \text{negl}(n),$$
  其中 $k \leftarrow \{0,1\}^n$，$f$ 均匀取自所有将 $(\{0,1\}^n)^*$ 映射到 $\{0,1\}^n$ 的真随机函数.
- **(Theorem 4.12，信息论核心界)** 将 $F_k$ 换作真随机函数 $g \leftarrow \text{Func}_n$，则对<strong>任意（哪怕算力无界）</strong>在至多 $q$ 个输入组成的无前缀集合上查询、且最长输入不超过 $\ell$ 个分组的区分器 $D$，都有
  $$\left|\Pr\left[D^{\text{CBC}_g(\cdot)}(1^n) = 1\right] - \Pr\left[D^{f(\cdot)}(1^n) = 1\right]\right| \leqslant \dfrac{q^2 \ell^2}{2^n}.$$
:::

一旦有了 Theorem 4.11，只要我们先用任意**无前缀编码** $\text{encode}: \{0,1\}^* \to (\{0,1\}^n)^+$（即任意 $m_1 \neq m_2$ 都有 $\text{encode}(m_1)$ 不是 $\text{encode}(m_2)$ 的前缀）处理消息，再输出 $\text{CBC}_k(\text{encode}(m))$，就立刻由 Construction 4.5 的逻辑得到了安全 MAC！
- 当所有允许的消息等长（均为 $\ell n$）时，恒等映射 $\text{encode}(m) = m$ 天然无前缀（等长的两个不同串不可能互为前缀），立刻推出基本 CBC-MAC 安全（Theorem 4.10）；
- 对任意长度消息（$|m| < 2^n$），前置长度编码 $\text{encode}(m) = \langle |m| \rangle \| m \| 0^{\text{pad}}$ 天然无前缀（若长度不同则首块就已不同；若长度相同则编码后总长相同，也不可能互为前缀），立刻推出前置长度的变长 CBC-MAC 安全！

::: proof collapse Theorem 4.12 之证明概要（平滑性方法） {#cbc-mac-prf}
证明分为两步：先定义并证明 $\text{CBC}_g$ 满足 **$(q, \ell, \delta)$-平滑性(smoothness)**（其中 $\delta = q^2 \ell^2 / 2^n$），再由平滑性导出自适应区分优势上界 $\delta$.

**1. 平滑性定义与碰撞分析（Claim 4.13）**：
称 $\text{CBC}$ 是 $(q, \ell, \delta)$-平滑的，如果对任意无前缀集合 $P = \{X_1, \ldots, X_q\}$（每串至多 $\ell$ 个块）以及任意目标输出元组 $t_1, \ldots, t_q \in \{0,1\}^n$，都有
$$\Pr_{g \leftarrow \text{Func}_n}\left[\forall\, i:\, \text{CBC}_g(X_i) = t_i\right] \geqslant (1 - \delta) \cdot 2^{-nq}.$$

对每个 $X = (x_1, \ldots, x_m) \in P$，记计算 $\text{CBC}_g(X)$ 过程中依次喂给 $g$ 的输入序列为 $\mathcal{C}_g(X) = (I_1, \ldots, I_m)$，其中 $I_1 = x_1$，$I_k = \text{CBC}_g(x_1, \ldots, x_{k-1}) \oplus x_k$. 若单条消息内部出现 $I_i = I_j$（$i \neq j$），或两条消息 $X, X'$ 之间出现 $I_i = I_j'$ 但它们对应的前缀 $(x_1, \ldots, x_i) \neq (x_1', \ldots, x_j')$，则称发生了**非平凡碰撞(non-trivial collision)**，记整个集合 $P$ 上发生非平凡碰撞的事件为 $\mathsf{Coll}$.

- **关键观察（无前缀性的作用）**：判定 $\mathsf{Coll}$ 是否发生，只需按步揭示 $g$ 在所有序列**除最后一个输入外**（即 $I_1, \ldots, I_{m-1}$）上的取值即可！假设揭示完这些值后 **$\mathsf{Coll}$ 未发生**，那么所有 $q$ 条消息各自的最后一个输入点 $I_m^{(1)}, \ldots, I_m^{(q)}$ 不仅**彼此互不相同**，而且**绝不可能等于任何一条消息之前已经揭示过取值的非末尾输入点 $I_j'$**——否则由未发生非平凡碰撞将推出某条完整的 $X$ 等于另一条 $X'$ 的真前缀 $(x_1', \ldots, x_j')$，直接与 $P$ 无前缀矛盾！
  既然这 $q$ 个末尾输入点全都是从未采样过的互异新鲜点，真随机函数 $g$ 在它们上面的输出 $\text{CBC}_g(X_1), \ldots, \text{CBC}_g(X_q)$ 就完全独立且均匀分布，故
  $$\Pr\left[\forall\, i:\, \text{CBC}_g(X_i) = t_i \,\middle|\, \overline{\mathsf{Coll}}\right] = 2^{-nq}.$$
- **碰撞概率上界**：固定任意两条最长 $\ell$ 块的不同消息 $X_i, X_j \in P$（设它们最长公共前缀为 $t < \ell$ 个块），逐步采样至多 $2\ell - t - 2$ 个非末尾点；由[递进联合界（Proposition A.9）](appendix.md#sequential-union)，每步新生成的输入与已有输入撞车的条件概率之和不超过 $2^{-n} \sum_{k=2}^{2\ell - t - 1} k < 2\ell^2 \cdot 2^{-n}$. 对所有 $\binom{q}{2} < q^2 / 2$ 对消息取[联合界](appendix.md#union-bound)，即得
  $$\Pr[\mathsf{Coll}] < \dfrac{q^2}{2} \cdot \dfrac{2\ell^2}{2^n} = \dfrac{q^2 \ell^2}{2^n} = \delta.$$

因此 $\Pr[\forall\, i: \text{CBC}_g(X_i) = t_i] \geqslant \Pr[\forall\, i: \text{CBC}_g(X_i) = t_i \mid \overline{\mathsf{Coll}}] \cdot (1 - \Pr[\mathsf{Coll}]) \geqslant (1 - \delta) 2^{-nq}$，平滑性得证.

**2. 由平滑性导出不可区分性**：
对确定性自适应区分器 $D$，令指示函数 $\alpha(\vec{X}, \vec{t}) = 1$ 当且仅当 $D$ 在交互中依次发出无前缀查询序列 $\vec{X} = (X_1, \ldots, X_q)$、收到回答 $\vec{t} = (t_1, \ldots, t_q)$ 并最终输出 $1$. 于是：
$$\begin{aligned}
\Pr\left[D^{\text{CBC}_g(\cdot)}(1^n) = 1\right]
&= \sum_{\vec{X}\text{ prefix-free},\, \vec{t}} \alpha(\vec{X}, \vec{t}) \cdot \Pr\left[\forall\, i:\, \text{CBC}_g(X_i) = t_i\right] \\
&\geqslant \sum_{\vec{X}\text{ prefix-free},\, \vec{t}} \alpha(\vec{X}, \vec{t}) \cdot (1 - \delta) \cdot 2^{-nq} = (1 - \delta) \cdot \Pr\left[D^{f(\cdot)}(1^n) = 1\right],
\end{aligned}$$
整理即得 $\Pr[D^{f(\cdot)}(1^n) = 1] - \Pr[D^{\text{CBC}_g(\cdot)}(1^n) = 1] \leqslant \delta$；对 $D$ 输出 $0$ 的情形做对称推导即得绝对值上界 $\delta = q^2 \ell^2 / 2^n$.
:::

## GMAC 与 Poly1305

CBC-MAC 的一个性能瓶颈在于：每认证一个明文分组都必须串行调用一次分组密码（消息多长就要调多少次密码学原语）. 本节介绍被现代互联网标准（如 TLS 1.3）广泛采用的 Carter-Wegman 范式及其实例 **GMAC** 与 **Poly1305**：它们先用一个纯代数/组合学构造的快速**差分泛函(Difference-Universal Function)**{.marker} 把任意长消息压缩成短摘要，最后**只调用一次**伪随机函数进行掩码加密，兼具极高的吞吐量、并行性与更优的具体安全界.

### 基于差分泛函构造 MAC

设带密钥函数 $h$ 在安全参数 $n$ 下将密钥空间 $\mathcal{K}_n$ 与消息空间 $\mathcal{M}_n$ 映射到某个有限阿贝尔群 $(\mathcal{T}_n, +)$ 中：

::: thm Definition 4.14: Difference-Universal Function {#diff-univ-def}
若对所有 $n$、任意两条不同消息 $m, m' \in \mathcal{M}_n$ 以及群中任意元素 $\Delta \in \mathcal{T}_n$，都有
$$\Pr_{k \leftarrow \mathcal{K}_n}\left[h_k(m) - h_k(m') = \Delta\right] \leqslant \varepsilon(n),$$
则称带密钥函数 $h$ 是 **$\varepsilon(n)$-差分泛函($\varepsilon(n)$-difference universal)**（显然必有 $\varepsilon(n) \geqslant 1/|\mathcal{T}_n|$）.
:::

注意差分泛函是一种**无需任何计算困难性假设**即可无条件构造出来的纯数学对象，但它本身并不直接保密或抗多次查询；我们需要用一个 PRF $F: \{0,1\}^n \times \{0,1\}^n \to \mathcal{T}_n$ 生成每次认证的新鲜掩码 $F_{k_F}(r)$ 将 $h_{k_h}(m)$ 保护起来：

::: thm Construction 4.15: MAC from Difference-Universal Function and PRF {#cw-mac}
令 $h$ 为映射到群 $\mathcal{T}_n$ 的带密钥函数，$F$ 为将 $n$ 比特输入映射到 $\mathcal{T}_n$ 的伪随机函数，构造消息空间为 $\mathcal{M}_n$ 的 MAC 如下：
- $\text{Gen}(1^n)$：独立均匀选择 $k_h \leftarrow \mathcal{K}_n$ 和 $k_F \leftarrow \{0,1\}^n$，输出复合密钥 $(k_h, k_F)$.
- $\text{Mac}_{k_h, k_F}(m)$：均匀随机选择 $r \leftarrow \{0,1\}^n$，在群 $\mathcal{T}_n$ 中计算并输出标签
  $$t := \left\langle r,\, h_{k_h}(m) + F_{k_F}(r) \right\rangle.$$
- $\text{Vrfy}_{k_h, k_F}(m, \langle r, s \rangle)$：当且仅当 $s = h_{k_h}(m) + F_{k_F}(r)$ 时输出 $1$，否则输出 $0$.
:::

值得注意的是，这是我们遇到的第一个**随机化 MAC**，因此我们需要直接证明它满足**强不可伪造性(Strong Security)**：

::: thm Theorem 4.16: Construction 4.15 is Strongly Secure
若 $h$ 是 $\varepsilon(n)$-差分泛函（其中 $\varepsilon(n)$ 可忽略），且 $F$ 是伪随机函数，则 [Construction 4.15](#cw-mac) 是强安全的 MAC.
:::

::: proof collapse 定理之证明
设 PPT 敌手 $\mathcal{A}$ 至多查询预言机 $q = q(n)$ 次. 第一步同样将 $F_{k_F}$ 替换为真随机函数 $f: \{0,1\}^n \to \mathcal{T}_n$ 得到假想方案 $\widetilde{\Pi}$，由 PRF 归约可知 $|\Pr[\text{Mac-sforge}_{\mathcal{A}, \Pi}(n) = 1] - \Pr[\text{Mac-sforge}_{\mathcal{A}, \widetilde{\Pi}}(n) = 1]| \leqslant \text{negl}(n)$.

在 $\widetilde{\Pi}$ 中，设预言机回答 $m_1, \ldots, m_q$ 时生成的标签依次为 $\langle r_1, s_1 \rangle, \ldots, \langle r_q, s_q \rangle$，$\mathcal{A}$ 最终输出的伪造为 $\big(m, \langle r, s \rangle\big)$. 定义两个事件：
- $\mathsf{repeat}$：某两次预言机查询抽到了相同的随机数 $r_i = r_j$（$i \neq j$），由[生日界（Lemma A.15）](appendix.md#birthday-bound)知 $\Pr[\mathsf{repeat}] \leqslant \dfrac{q^2}{2^{n+1}}$；
- $\mathsf{new\text{-}r}$：敌手伪造输出中的 $r \notin \{r_1, \ldots, r_q\}$. 此时 $f(r)$ 在 $\mathcal{T}_n$ 上完全均匀随机且独立于敌手视角，故 $s = h_{k_h}(m) + f(r)$ 的概率恰为 $1/|\mathcal{T}_n| \leqslant \varepsilon(n)$.

最后分析 $\overline{\mathsf{repeat}} \wedge \overline{\mathsf{new\text{-}r}}$ 下的获胜概率：此时所有 $r_1, \ldots, r_q$ 互不相同，且敌手复用了其中唯一某次查询的随机数 $r = r_i$.
1. 由于 $r_1, \ldots, r_q$ 互异，真随机掩码 $f(r_1), \ldots, f(r_q)$ 彼此独立且均匀随机，像一次性密码本一样**把关于哈希密钥 $k_h$ 的一切信息彻底完美隐藏了起来**——从敌手的整个交互视角来看，$k_h$ 依然服从 $\mathcal{K}_n$ 上的均匀独立分布！
2. 若 $m = m_i$，则唯一能通过验证的 $s$ 就是 $h_{k_h}(m_i) + f(r_i) = s_i$，这会导致输出对 $(m_i, \langle r_i, s_i \rangle) \in \mathcal{Q}$，不构成 `Mac-sforge` 伪造；因此敌手若要获胜必须满足 $m \neq m_i$，且
   $$s = h_{k_h}(m) + f(r_i) \iff h_{k_h}(m) - h_{k_h}(m_i) = s - s_i.$$
   令 $\Delta := s - s_i$，由于 $k_h$ 独立于敌手选择的 $(m, m_i, \Delta)$，由 $h$ 的 $\varepsilon(n)$-差分泛函性质立得该概率不超过 $\varepsilon(n)$.

三部分相加可得：
$$\Pr[\text{Mac-sforge}_{\mathcal{A}, \widetilde{\Pi}}(n) = 1] \leqslant \dfrac{q^2}{2^{n+1}} + 2\varepsilon(n),$$
均为可忽略函数，得证.
:::

观察上面的证明可以发现，随机数 $r$ 唯一被用到的性质就是**各次认证中的 $r$ 互不重复**（即 $\mathsf{repeat}$ 不发生）. 因此在实际标准中，常常直接采用 **Nonce-based MAC** 的形式：将随机抽取的 $r$ 替换为绝不重复的 $\mathsf{nonce}$，这样不仅省去了 $q^2 / 2^{n+1}$ 的生日碰撞损失，如果收发双方已同步维护了 $\mathsf{nonce}$ 甚至无需随标签传输 $r$.

### 多项式实例化：GMAC 与 Poly1305 {#gmac-poly1305}

如何高效构造支持长消息、短密钥的差分泛函？答案非常优雅：**把消息看作[有限域](appendix.md#finite-fields) $\mathbb{F}$ 上的多项式系数，把密钥 $k \in \mathbb{F}$ 看作求值点**！

固定有限域 $\mathbb{F}$ 和最大块数上界 $\ell$. 对任意由少于 $\ell$ 个域元素组成的消息 $m = (m_1, \ldots, m_{\ell'-1}) \in \mathbb{F}^{<\ell}$（其中 $\ell' \leqslant \ell$），令最后一个系数 $m_{\ell'} \in \mathbb{F}$ 为消息长度 $\ell' - 1$ 在域中的编码，定义次数至多为 $\ell'$ 的无常数项多项式：
$$m(X) := m_1 \cdot X^{\ell'} + m_2 \cdot X^{\ell' - 1} + \cdots + m_{\ell'} \cdot X,$$
并定义带密钥函数 $h: \mathbb{F} \times \mathbb{F}^{<\ell} \to \mathbb{F}$ 为多项式在密钥点 $k \in \mathbb{F}$ 处的求值：
$$h_k(m) := m(k).$$

::: thm Theorem 4.17: Polynomial Evaluation is Difference-Universal
上述有限域多项式求值函数 $h$ 是 $(\ell / |\mathbb{F}|)$-差分泛函.
:::

::: proof collapse 定理之证明
任取两条不同消息 $m \neq m' \in \mathbb{F}^{<\ell}$ 及任意 $\Delta \in \mathbb{F}$，考察多项式
$$P(X) := m(X) - m'(X) - \Delta.$$
- 若 $m$ 与 $m'$ 长度相同，因 $m \neq m'$，必有某项系数不同，故 $P(X)$ 非零；
- 若 $m$ 与 $m'$ 长度不同，则编码长度的一次项系数 $m_{\ell'} \neq m'_{\ell''}$ 必然不同，故 $P(X)$ 的一次项系数非零，$P(X)$ 同样非零！

因此 $P(X)$ 总是有限域 $\mathbb{F}$ 上次数不超过 $\ell$ 的**非零多项式**，由代数学基本性质知它在 $\mathbb{F}$ 中至多有 $\ell$ 个根. 于是：
$$\Pr_{k \leftarrow \mathbb{F}}[h_k(m) - h_k(m') = \Delta] = \Pr_{k \leftarrow \mathbb{F}}[P(k) = 0] \leqslant \dfrac{\ell}{|\mathbb{F}|}.$$
:::

利用**秦九韶算法 / 霍纳法则(Horner's Rule)**{.marker}：令 $y_0 := 0$，递推计算 $y_i := (y_{i-1} + m_i) \cdot k$（$i = 1, \ldots, \ell'$），只需 $\ell'$ 次有限域乘法和 $O(1)$ 内存就能流式算出 $h_k(m)$，且密钥 $k$ 只有一个域元素大小！将这一框架落在两种不同的有限域上，就得到了当今最主流的两个高速标准 MAC：

- **GMAC**：选取二元扩域 $\mathbb{F}_{2^{128}}$（每个元素恰为 $128$ 比特串，域加法就是按位异或 $\oplus$，域乘法为无进位多项式乘法，现代 CPU 普遍内置了 `PCLMULQDQ` 等专用硬件指令加速），配合分组长度 $128$ 比特的分组密码（如 AES）实例化 Construction 4.15.
- **Poly1305**：选取大素数域 $\mathbb{F}_p$，其中素数 $p = 2^{130} - 5$ 专为高效软件大数取模算术精心挑选；由于 $h_{k_h}(m) \in \{0, \ldots, p-1\}$ 比 $128$ 比特略宽一点，最终标签对 $2^{128}$ 取模截断为 $\big\langle r,\, [h_{k_h}(m) + F_{k_F}(r) \bmod 2^{128}] \big\rangle$（可在安全性证明中严谨修正那一点点偏差），在缺乏硬件 AES/无进位乘法指令的移动与通用软件平台上速度极快.

::: tip 与 CBC-MAC 的全方位对比
设单条消息长 $\ell$ 个块，共认证 $q$ 条消息，分组长度 $n = 128$：
1. **密码原语调用开销**：CBC-MAC 共需调用 $q \cdot \ell$ 次分组密码；而 GMAC / Poly1305 **总共只需调用 $q$ 次分组密码**（其余全是廉价的有限域乘法）.
2. **具体安全界**：CBC-MAC 的伪造概率上界为 $O(q^2 \ell / 2^n)$（或本文证明的 $q^2 \ell^2 / 2^n$），而 GMAC / Poly1305 的伪造概率上界为 $O\big((q^2 + \ell)/2^n\big)$（$q^2$ 与 $\ell$ 从**相乘**变成了**相加**！）. 代入典型参数 $n = 128, q = 2^{40}, \ell = 2^{20}$：CBC-MAC 的安全界退化至约 $2^{-8}$，而 GMAC / Poly1305 依然高达约 $2^{-48}$（在 Nonce 模式下甚至完全消除 $q^2$ 碰撞项）！
:::

## 信息论安全的 MAC

> 本节对应教材带星号的 4.6 节，探讨面对**算力无界敌手**时的无条件消息认证（可与第二章的完善保密对比阅读）.

既然第二章有不依赖任何计算假设的完善保密加密（OTP），我们自然会问：是否存在面对**算力无界(unbounded)** 攻击者依然安全的**信息论 MAC**？

首先需要注意，信息论 MAC 不可能做到“伪造成功概率严格为 $0$”：无界攻击者哪怕什么都不看，直接随便蒙一个标签 $t \in \mathcal{T}$ 也有至少 $1/|\mathcal{T}|$ 的概率蒙对；或者随机猜一个密钥 $k \in \mathcal{K}$ 也有 $1/|\mathcal{K}|$ 的概率猜中. 因此我们能期待的最好水平就是让无界敌手的伪造概率不超过 $\max\{1/|\mathcal{T}|, 1/|\mathcal{K}|\}$，并且与 OTP 一样，必须限制同一密钥认证消息的次数——最基础的情形是**一次消息认证码(One-Time MAC)**.

::: thm Definition 4.18: Information-Theoretic One-Time MAC
定义一次消息认证实验 $\text{Mac-forge}_{\mathcal{A}, \Pi}^\text{1-time}$：实验者生成 $k \leftarrow \text{Gen}$；敌手 $\mathcal{A}$ 选择**单条**消息 $m'$ 并获得其标签 $t' \leftarrow \text{Mac}_k(m')$；随后 $\mathcal{A}$ 输出 $(m, t)$，当且仅当 $\text{Vrfy}_k(m, t) = 1$ 且 $m \neq m'$ 时实验输出 $1$.

若对<strong>所有（包括算力无界的）</strong>敌手 $\mathcal{A}$，都有
$$\Pr\left[\text{Mac-forge}_{\mathcal{A}, \Pi}^\text{1-time} = 1\right] \leqslant \varepsilon,$$
则称 $\Pi$ 是 **$\varepsilon$-安全的一次 MAC**.
:::

### 基于强泛函构造一次 MAC

::: thm Definition 4.19: Strongly Universal Function
称函数 $h: \mathcal{K} \times \mathcal{M} \to \mathcal{T}$ 是**强泛函(Strongly Universal / Pairwise Independent)**{.marker}，如果对任意不同的 $m, m' \in \mathcal{M}$ 以及任意（不必不同的）$t, t' \in \mathcal{T}$，都有
$$\Pr_{k \leftarrow \mathcal{K}}\left[h_k(m) = t \wedge h_k(m') = t'\right] = \dfrac{1}{|\mathcal{T}|^2}.$$
:::

换句话说，当 $k$ 均匀随机时，任意两个不同输入点上的输出 $h_k(m)$ 与 $h_k(m')$ 是**两两独立且均匀分布**的——在只求值不超过两次的前提下，强泛函的行为和真随机函数一模一样！因此直接令 $\text{Mac}_k(m) := h_k(m)$（**Construction 4.20**），即使无界敌手看到了 $h_k(m') = t'$，任何其他消息 $m \neq m'$ 的真实标签 $h_k(m)$ 在其条件分布下依然均匀分布于 $\mathcal{T}$，敌手猜中的概率严格等于 $\dfrac{1}{|\mathcal{T}|}$（**Theorem 4.21**）.

最经典的强泛函构造建立在素数模算术 $\mathbb{Z}_p = \{0, \ldots, p-1\}$（$p$ 为素数）上：取 $\mathcal{M} = \mathcal{T} = \mathbb{Z}_p$，密钥空间 $\mathcal{K} = \mathbb{Z}_p \times \mathbb{Z}_p$，定义仿射函数
$$h_{a, b}(m) := [a \cdot m + b \bmod p].$$

::: thm Theorem 4.22: Affine Function over $\mathbb{Z}_p$ is Strongly Universal
对任意素数 $p$，上述 $h_{a, b}(m) = [a \cdot m + b \bmod p]$ 是强泛函，从而直接给出一个 $(1/p)$-安全的一次 MAC.
:::

::: proof collapse 定理之证明
固定任意 $m \neq m' \in \mathbb{Z}_p$ 和任意 $t, t' \in \mathbb{Z}_p$. 方程组
$$\begin{cases} a \cdot m + b \equiv t \pmod p \\ a \cdot m' + b \equiv t' \pmod p \end{cases}$$
是 $\mathbb{Z}_p$ 上关于未知数 $(a, b)$ 的二元一次线性方程组. 因为 $m \neq m'$，所以 $(m - m') \not\equiv 0 \pmod p$ 在素数域 $\mathbb{Z}_p$ 中存在唯一乘法逆元，方程组有**唯一解** $a = [(t - t')(m - m')^{-1} \bmod p]$，$b = [t - a \cdot m \bmod p]$. 故在全部 $p^2$ 个均匀随机密钥 $(a, b)$ 中恰有 $1$ 个满足条件，概率恰为 $1/p^2 = 1/|\mathcal{T}|^2$.
:::

### 基于差分泛函构造一次 MAC

强泛函一次 MAC 的密钥 $(a, b)$ 长度大约是消息长度的两倍. 如果改用条件更弱的 **$\varepsilon$-差分泛函** $h: \mathcal{K} \times \mathcal{M} \to \mathcal{T}$（即对 $\forall\, m \neq m', \Delta \in \mathcal{T}$ 有 $\Pr_k[h_k(m) - h_k(m') = \Delta] \leqslant \varepsilon$，**Definition 4.23**；例如 $h_k(m) = [k \cdot m \bmod p]$ 虽然因 $h_k(0) \equiv 0$ 不是强泛函，却是 $1/p$-差分泛函），再额外配上一个一次性掩码 $r \leftarrow \mathcal{T}$：
- 密钥为 $(k, r) \leftarrow \mathcal{K} \times \mathcal{T}$，标签为 $t := h_k(m) + r$（**Construction 4.24**）.

不难证明该方案是 **$\varepsilon$-安全的一次 MAC**（**Theorem 4.25**）：因为敌手观察到的 $t' = h_k(m') + r$ 被均匀独立的 $r$ 彻底掩盖，无法泄露关于 $k$ 的任何信息；而要对 $m \neq m'$ 伪造出 $t = h_k(m) + r$，就必须同时满足 $h_k(m) - h_k(m') = t - t'$，这在未知的均匀 $k$ 下发生概率至多为 $\varepsilon$. 结合上一节的多项式求值差分泛函（密钥只有一个域元素，远短于长消息 $m$），我们不仅能大幅缩短长消息一次 MAC 的密钥长度，而且把这里的一次性掩码 $r$ 替换为 PRF 生成的伪随机掩码序列 $F_{k_F}(r_i)$，正是上一节 **Construction 4.15（GMAC / Poly1305）** 的灵感源头！

### 信息论 MAC 的局限性

最后，正如香农定理揭示了完善保密加密的密钥长度下界 $|\mathcal{K}| \geqslant |\mathcal{M}|$ 一样，信息论安全的 MAC 也存在无法逾越的密钥长度下界：

::: thm Theorem 4.26: Key-Space Lower Bound for One-Time MACs
设 $|\mathcal{M}| \geqslant 2$. 若 $\Pi = (\text{Gen}, \text{Mac}, \text{Vrfy})$ 是密钥空间为 $\mathcal{K}$ 的 $\varepsilon$-安全一次 MAC，则必然满足
$$|\mathcal{K}| \geqslant \varepsilon^{-2}.$$
特别地，任何 $2^{-n}$-安全的一次 MAC，其密钥长度至少为 $2n$ 比特.
:::

::: proof collapse 定理之证明
任取两条不同消息 $m_0 \neq m_1 \in \mathcal{M}$. 对任意可能的标签 $t_0$，定义使 $t_0$ 成为 $m_0$ 合法标签的密钥子集：
$$\mathcal{K}(t_0) := \{k \in \mathcal{K} \mid \text{Vrfy}_k(m_0, t_0) = 1\}.$$
首先，对任意 $t_0$ 必有 $|\mathcal{K}(t_0)| \leqslant \varepsilon \cdot |\mathcal{K}|$——否则算力无界的敌手甚至无需参考查询结果，直接盲输出 $(m_0, t_0)$（在向预言机查询 $m_1$ 之后）就能以至少 $|\mathcal{K}(t_0)| / |\mathcal{K}| > \varepsilon$ 的概率伪造成功（注：这里假设密钥均匀分布，一般分布下将计数改为概率测度 $\Pr[K \in \mathcal{K}(t_0)] \leqslant \varepsilon$ 同理成立）.

现在构造如下无界敌手 $\mathcal{A}$：先向预言机请求 $m_0$ 的标签并收到 $t_0$（必有真实密钥 $k^* \in \mathcal{K}(t_0)$），随后从候选集 $\mathcal{K}(t_0)$ 中均匀随机挑一个密钥 $k \leftarrow \mathcal{K}(t_0)$，输出伪造 $\big(m_1, \text{Mac}_k(m_1)\big)$. 只要挑中的 $k$ 恰好等于真实密钥 $k^*$，伪造就必定成功！因此伪造成功概率至少为：
$$\sum_{t_0} \Pr[\text{Mac}_{k^*}(m_0) = t_0] \cdot \dfrac{1}{|\mathcal{K}(t_0)|} \geqslant \sum_{t_0} \Pr[\text{Mac}_{k^*}(m_0) = t_0] \cdot \dfrac{1}{\varepsilon \cdot |\mathcal{K}|} = \dfrac{1}{\varepsilon \cdot |\mathcal{K}|}.$$
由方案是 $\varepsilon$-安全的一次 MAC 可知 $\dfrac{1}{\varepsilon \cdot |\mathcal{K}|} \leqslant \varepsilon$，即 $|\mathcal{K}| \geqslant \varepsilon^{-2}$.
:::

将这一证明直接推广到允许敌手查询 $\ell$ 条消息的 **$\varepsilon$-安全 $\ell$ 次 MAC**，可以得到 $|\mathcal{K}| \geqslant \varepsilon^{-(\ell + 1)}$（密钥长度至少为 $(\ell + 1) \log_2(1/\varepsilon)$）. 这从数学上严格宣告了：**不存在能够用有限长固定密钥对任意多条消息提供信息论安全认证的 MAC**——要在实际系统中用短密钥认证海量消息，回到计算安全范式是必然的选择.
