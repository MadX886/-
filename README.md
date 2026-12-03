# DeepSeek 余额

在 DSH 输入框下方的状态行显示 DeepSeek 账户余额；悬停展开当日计费状态（今天是否全天优惠、现在处于高峰还是优惠时段）。

- 收起：`● 余额 ¥45.90  [优惠中 · 5 折]  ⌃`
- 展开：计费时段 + 今日结论 + 当前时段（工作日另附高峰区间）
- 每 60 秒刷新一次；Host 侧缓存，同一分钟内不会重复请求

## 安装

已通过 **插件管理器** 以本地目录方式安装（profile 的 `node_modules` 链接到本目录）。在其他 profile 安装：

1. 打开 **插件** 设置，选择 **添加插件**，选中本目录
2. 刷新页面

## 数据来源

`GET https://api.deepseek.com/user/balance`，使用 `DEEPSEEK_API_KEY` 凭据（与模型调用同一把 Key）。

- Key 只在 Host 侧读取，浏览器只拿到余额 JSON
- 币种：优先 CNY，否则取接口返回的第一种
- 余额归 Key 所属账户；如果 UI 登录的是另一个账号，以 Key 为准

## 计费时段

北京时间，按 DeepSeek 现行价目：

- 高峰：**工作日 09:00–12:00、14:00–18:00**（标准价）
- 其余时间：约 **5 折**
- 周末与法定节假日：**全天 5 折**

「今日全天优惠」使用内置的 **2026 年中国法定节假日**表判断；2027 年起需要在 `client.js` 的 `HOLIDAYS` 里补充（或后续改成配置项）。

## 配置（可选）

在 profile 的 `cordis.patch.yml` 对应行加 `config`：

```yaml
- insert:
    - id: deepseek-balance
      name: '@local/deepseek-balance'
      config:
        refreshSeconds: 60
        # apiKey: sk-...   # 可选：不填则读 DEEPSEEK_API_KEY
```

## 文件

| 文件 | 作用 |
|---|---|
| `index.js` | Host：读 Key、请求余额、60s 缓存、`/dsh-balance-widget` JSON 路由 |
| `client.js` | Client：状态行胶囊 + 悬停浮层，轮询 Host 路由 |
| `cordis.patch.yml` | 注册 Host 行 |
| `locale/*.json` | 插件标题与描述 |
| `icon.svg` | 插件图标 |

## 已知限制

- 浮层向上展开，会暂时盖住输入框（与「上下文」仪表行为一致），移开即恢复
- 只展示一个币种
- 需要 `webServer` 服务（Web 端与桌面端都有）
- 余额低于 ¥5 金额转琥珀色；`is_available = false` 转红
