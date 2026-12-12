# 角色网格来源

[Quaternius · Universal Base Characters](https://quaternius.com/packs/universalbasecharacters.html) 的作者授权为 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)，允许个人、教育和商业使用。使用本机已有的 Superhero Male 通用角色网格，SHA-256 为 `a466828c67a4acc9b2413212ce6d9cde235e3aed9b675680c14fd9673858f118`。此处只保留面部、眉眼和手部的减面、重采样几何数据。导出脚本为 `scripts/build_people_CX.py`，需要 Blender 5.2 及对应哈希的原始 GLB。没有复制源项目、全身模型或贴图。

`scripts/people_CX.js` 为此次展厅编写，服装、发型、鞋、随身道具、体形和姿态均按展厅角色生成。角色均为虚构成年人，未使用真实嘉宾的照片或肖像。

## 数字人头模 · 2026-12-13 展厅版

近景模型采用 [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox/tree/0943055db6ec570bcef9f2c8b41c9e5467c808f9/Assets/Avatars/Adults) 的 10 套成年人头模及原始贴图。取自 Female Adult 03、05、08、11 和 Male Adult 02、05、06、07、09、10。经 Blender 按眼位对齐、裁取头部、分离脸和发片、适配眨眼与微笑、压缩贴图和几何后用于 29 位虚构角色。原有 Quaternius 数据用于手部及加载回退。远景用简化模型。未使用真实参会者的照片。
MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
