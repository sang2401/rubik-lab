# Third-party color algorithms (V3.2.9)

Adapted portions:
- [ductm54/rubik_solver](https://github.com/ductm54/rubik_solver/tree/74b66ff2182d101805f38bca18dcc5276c3cb90c), src/vision/color.ts (dominant color and adaptive red/orange gap), src/vision/detect.ts (center ring sampling).
- [donsolo-khalifa/RubikSolver](https://github.com/donsolo-khalifa/RubikSolver/tree/5476af8588d0cc5b71c865162de2879b4d8185e9), backend/app/vision/color.py (capped chroma feature, unknown review flag).

Both are MIT. Rubik Lab adapts thresholds, bounded sample count, center geometry and uncertainty gates. No external runtime dependency or model replacement.

MIT License

Copyright (c) 2026 ductm54
Copyright (c) 2026 donsolo-khalifa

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
