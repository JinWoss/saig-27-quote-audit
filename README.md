# 核单台 · 物料清单与报价复核

[点击打开独立演示](https://saig27-quote.dependablesnapdragon64.chatgpt.site)　·　[下载完整源码及单文件应用](https://saig27-quote.dependablesnapdragon64.chatgpt.site/source.zip)

![报价与差异定位](examples/mismatch.png)

## 评委试用

1. 打开虚构样例，查看[原始报价](examples/quote.png)。未税合计 7,706.40 元，按 6% 演示税率计算税额 462.38 元，含税 8,168.78 元。
2. 保持核对底表不变，在报价明细中修改尺寸、数量、价格和税率，或删除一行。也可直接点击「演示 5 处错漏」。点击右侧异常项定位相应单元格，漏项会定位到[核对底表](examples/reference.png)。
3. 「按底表恢复报价」后锁定当前金额，更改原单大写即可看到[大写不一致](examples/words.png)。有待核项时不能正式导出。不要把未经确认的明细覆盖到底表。
4. 价格库支持模板导入与修改。面积按宽 × 高 × 数量计价，金额逐行舍入至分，总未税额乘税率计算税额。点击保存版本后从项目历史重新打开。清除浏览器数据前请导出。

[客户报价 Excel](examples/sample.xlsx) · [客户报价 PDF](examples/sample.pdf) · [虚构价格表](examples/prices.xlsx) · [价格库预览](examples/prices.png)

## 运行与测试

使用 Node.js 24，在本目录运行 npm install、npm test、npm run build。生成的 index.html 支持静态部署。engine.cjs 包含定点核价和差异计算，storage.ts 包含本地存储和 Excel 处理。快速拆单按关键词匹配，规格和单价须人工复核。示例结果不代表现场评分。依赖许可见 THIRD_PARTY_NOTICES.txt。

