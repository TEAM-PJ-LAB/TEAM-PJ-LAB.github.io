---
title: "Meet Portwright: new Linux security fixes for the kernels devices actually ship"
description: "Portwright finds the Linux security fixes a vendor kernel is missing, ports each one, checks that it builds for the board, and writes the patches, a report and VEX."
title_ko: "Portwright 소개: 기기에 실제로 들어간 커널에 새 리눅스 보안 수정을"
description_ko: "Portwright는 벤더 커널에 빠진 리눅스 보안 수정을 찾아 옮기고, 보드에서 빌드되는지 확인한 뒤 패치와 보고서, VEX를 만듭니다."
---

<div class="en" markdown="1">

Routers, gateways and industrial boards often run a Linux kernel that the chip vendor froze years ago. New security fixes keep landing upstream, but many no longer fit that old tree: on NXP linux-imx lf-5.15.y, 15 of 40 recent fixes did not apply or compile as they were. Someone has to port each one by hand, and under the EU Cyber Resilience Act, vulnerability reporting obligations for manufacturers apply from September 11, 2026.

[Portwright by Team PJ](/portwright/) does that work. It finds the stable fixes with a CVE that a vendor kernel does not have and sets aside the ones that cannot affect the board's configuration, giving a reason for each. It ports the rest: patch tools first, and an AI agent only for the hunks they cannot apply. Every patch must build under the board's configuration, and the output is the patches, a report and VEX (OpenVEX and CycloneDX).

## Where it stands

On our newest held-out set (100 fixes the upstream patch does not apply to, Linux 6.6, trees from AMD/Xilinx, NXP, Raspberry Pi and TI, engine 0.94.0, December 7, 2026):

- **72 of 100** fixes ported correctly, with **0** wrong patches among its 72 claims. A general coding agent on the same set got 25 right and 59 wrong of 84 claims.
- **$0.0038** in model cost and **19.3 s** per task, against $0.0632 and 22.3 s for the coding agent
- 163 complete runs, 16,122 judged task results and 60 engine versions so far

Portwright is a pre-release command-line tool, and these numbers say the method works on these samples, not that every patch is proven correct. Kernel engineers have not reviewed the patches yet, and a build or a boot is not the same as a fix: exploit reproduction and runtime tests are still to come. The numbers above come from committed files and update on our [live results page](/live/).

If your devices ship a vendor Linux kernel, we are looking for embedded device makers to try Portwright on their own BSP kernel. Real scan output, sample files and a free check are on the [product site](https://team-pj-lab.github.io/portwright-site/), or write to [pj.southkorea@gmail.com](mailto:pj.southkorea@gmail.com?subject=%5BPortwright%5D%20Inquiry).

[About Portwright →](/portwright/)

</div>

<div class="ko" markdown="1">

공유기, 게이트웨이, 산업용 보드에는 칩 벤더가 몇 년 전에 멈춰 둔 리눅스 커널이 들어가 있는 경우가 많습니다. upstream에는 새 보안 수정이 계속 들어오지만, 상당수는 그 오래된 트리에 맞지 않습니다. NXP linux-imx lf-5.15.y에서는 최근 수정 40건 중 15건이 그대로는 적용되지 않거나 컴파일되지 않았습니다. 누군가 하나하나 손으로 옮겨야 하고, EU 사이버 복원력법(CRA)에 따라 2026년 9월 11일부터 제조사의 취약점 보고 의무가 적용됩니다.

[Portwright by Team PJ](/portwright/)가 이 일을 합니다. 벤더 커널에 없는 CVE 붙은 stable 수정을 찾고, 보드 설정에 영향이 없는 수정은 이유를 적어 걸러 냅니다. 나머지는 옮깁니다. 패치 도구를 먼저 쓰고, 그래도 안 되는 hunk만 AI 에이전트가 다시 씁니다. 모든 패치는 보드 설정에서 빌드되어야 하며, 결과로 패치 · 보고서 · VEX(OpenVEX, CycloneDX)를 만듭니다.

## 지금 어디까지 왔나

가장 최근 held-out 세트 기준입니다(upstream 패치가 그대로 적용되지 않는 수정 100건, Linux 6.6, AMD/Xilinx · NXP · Raspberry Pi · TI 트리, 엔진 0.94.0, 2026년 12월 7일).

- 수정 **100건 중 72건**을 올바르게 옮겼고, 성공이라고 한 72건 중 틀린 패치는 **0건**입니다. 같은 세트에서 일반 코딩 에이전트는 84건을 성공이라고 했고, 그중 25건이 맞고 59건이 틀렸습니다.
- 태스크 1건당 모델 비용 **$0.0038**, 시간 **19.3초**. 코딩 에이전트는 $0.0632, 22.3초입니다
- 지금까지 완주 실행 163회, 판정된 태스크 결과 16,122건, 엔진 버전 60개

Portwright는 출시 전 명령줄 도구입니다. 위 수치는 "이 표본에서 방법이 통한다"는 뜻이지, 모든 패치가 맞다고 증명됐다는 뜻이 아닙니다. 아직 커널 엔지니어가 패치를 검토하지 않았고, 빌드나 부팅이 곧 해결은 아닙니다. 공격 재현과 실행 시험은 앞으로 할 일입니다. 위 수치는 커밋된 파일에서 나오며 [실시간 결과 페이지](/live/)에서 갱신됩니다.

기기에 벤더 리눅스 커널을 쓰고 계신다면, 자사 BSP 커널로 Portwright를 시험해 볼 임베디드 기기 제조사를 찾고 있습니다. 실제 스캔 결과, 샘플 파일, 무료 진단은 [제품 사이트](https://team-pj-lab.github.io/portwright-site/)에 있고, [pj.southkorea@gmail.com](mailto:pj.southkorea@gmail.com?subject=%5BPortwright%5D%20Inquiry)으로 연락하셔도 됩니다.

[Portwright 자세히 보기 →](/portwright/)

</div>
