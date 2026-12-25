"""讀 workflow YAML 的共用小工具（不是測試檔；PyYAML 不在 requirements.txt 裡）。"""

import re


def active_text(path):
    """回傳去掉註解的內文：整行註解與行尾註解都不算數。

    守門測試是用正則掃 workflow 文字的。不先去掉註解的話，「把舊版本註解掉留著」
    （`# node-version: 20`）會讓測試假紅，「把該有的設定註解掉」則會假綠。

    只是文字比對、不是 YAML 解析：`#` 前面是空白或行首就當成註解。引號裡的 ` #`
    也會被切掉，目前的 workflow 裡沒有哪個被測的欄位長這樣。
    """
    return "\n".join(
        re.sub(r"(^|\s)#.*$", "", line)
        for line in path.read_text(encoding="utf-8").splitlines()
    )
