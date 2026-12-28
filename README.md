# TeamPJ — Software & Ventures

TeamPJ 공식 웹사이트 · https://team-pj-lab.github.io (한국어 / English)

TeamPJ는 소프트웨어를 중심으로 다양한 사업을 설계하고 운영하는 회사입니다. PJ는 **Pioneering Journey**의 약자입니다.

- **CEO** 정우진 (Jung Woojin) · **CTO** 박부건 (Park Bugeon) · **CCO**(Chief Communications Officer) 이언석 (Lee Eonseok)
- **Contact** — pj.southkorea@gmail.com (대외 연락: 이언석)

## Stack

GitHub Pages가 Jekyll로 빌드합니다. 공통 틀은 `_layouts/default.html` 하나이고, 페이지는 그 틀을 공유합니다.

| | |
|---|---|
| `index.html` | 홈. 중심은 "TeamPJ는 무엇을 하는가"이고 어떤 제품도 앞에 두지 않습니다. 히어로(회사가 하는 일 한 문장이 타이핑되듯 나옴, `data-typed`) · 글자 띠 두 줄(`.hm-stream`: 기업이 겪는 상황 / 우리 소프트웨어가 하는 일, 반대 방향으로 흐름) · 하는 일(`#what`, 검은 섹션: 상황마다 곳 · 상황 · 우리 소프트웨어가 하는 일 · 해당 제품) · 제품 카드 4개(`#products`: Portwright · Interlock · CISS · Frontling, 같은 크기) · 회사 소개 · 기술 · 실적 요약 · 소식 · 팀 · 투자자 · 연락처. 상황 행을 추가하면 히어로 글자 띠(`stream_a` · `stream_b`)에도 같은 항목을 넣습니다. Portwright의 결과 수치는 홈에 적지 않고 제품 사이트로 연결합니다. 홈 실적(`#achievements`)은 TeamPJ 이름으로 받은 상만 보여 주고 실적 페이지로 연결 |
| `track-record/index.html` | 실적 (TeamPJ 이름으로 받은 상 · 선정 · 구성원 개인 수상 · 제품 수치). 수상을 추가하면 홈 실적에도 같은 항목을 넣습니다 |
| `frontling/index.html` | Frontling 소개 (개발 중 · 왜 · 작동 방식 · 힌트 사다리 · 학생이 얻는 것 · 현황 · 파일럿 문의). 아이콘은 `_includes/frontling-logo.html`, 마일스톤 그림은 `_includes/frontling-trail.html` |
| `portwright/index.html` | Portwright 짧은 소개 (한 줄 소개 · 하는 일 3단계 `.pp-trio` · 제품 사이트 안내 목록 · 문의). Portwright는 전용 사이트(`TEAM-PJ-LAB/portwright-site`, https://team-pj-lab.github.io/portwright-site/)가 있으므로 수치 · 한계 · 테스트 로그 · 스캔 예시 · CRA 대응 표는 그곳에서만 관리하고, 이 페이지와 `/results/`는 해당 위치(`#results` · `progress.html` · `#scan` · `#data` · `#cra` · `#status` · `#contact`)로 연결만 합니다. 제품 사이트의 앵커 이름이 바뀌면 이 목록도 고칩니다 |
| 제품 페이지 공통 틀 | 3개 제품 페이지(Frontling · Interlock · CISS)는 같은 다섯 덩어리 구성입니다: ① 제목 한 줄 + 큰 제품 화면(`.pp-hero` · `.pp-shot` · `.win`) ② 큰 제목 없는 숫자 띠(`.pp-strip`) ③ 기능 2~3줄, 기능마다 그 기능의 실제 화면을 좌우 번갈아(`.pp-feats` · `.pp-feat` · `.pp-feat--flip`) ④ 실험 결과(있는 제품만, 긴 설명은 접기 `.pp-more`) ⑤ 현재 상태 카드(만든 것 · 한계 · 다음 할 일). 화면 속 내용은 실제 출력 · 스크린샷만 씁니다: Interlock은 데모 영상 속 대시보드 문구, CISS · Frontling은 각 사이트의 실제 화면(`assets/ciss/`, `assets/frontling/`). Portwright는 전용 사이트가 있어 짧은 소개 페이지만 둡니다 |
| `apps/index.html` | Interlock 섹션 (소개 · 작동 방식 · 실험 결과 · 현황 · 업데이트 기록 · 사용 문의) |
| `_includes/charts/` | 실험 결과 막대그래프 (E4 · E11 · E11 시나리오별 · E8 · E6). `/results/`에서 씀. 수치는 각 실험 페이지의 공개 값 그대로 |
| `live/index.html` · `assets/js/live.js` | 실시간 평가 수치 (`/live/`). `live/data/*.json`(schema 1)을 모두 읽어 제품별 KPI · 막대 · 추이 · 표를 그립니다. 이 JSON은 손으로 고치지 않습니다: 각 제품 저장소의 워크플로가 결과가 바뀔 때 계산해 커밋합니다 (Portwright: `scripts/evidence_export.py` · Interlock: `yc` 저장소의 `experiments/live_export.py`, 둘 다 `.github/workflows/live-results.yml`). 새 제품은 자기 JSON을 `live/data/`에 올리면 탭이 생깁니다 |
| `board/index.html` | 게시판 목록 |
| `_posts/` | 게시글 (마크다운) |
| `admin/index.html` · `assets/js/admin.js` | 게시판 관리자 로그인 · 새 글 작성 (서버·DB·토큰 없음) |
| `_layouts/` | 공통 틀(`default.html`)과 글 틀(`post.html`) |
| `assets/css/style.css` · `assets/js/main.js` | 흰 바탕 · 검정 · 로고 주황(`--brand`) 기반에 테크 레이어(파일 끝의 "Tech layer" 블록: 시스템 바, JetBrains Mono 라벨 `--mono`, 설계도 격자, 번호 붙은 섹션, 모서리 괄호 카드, 검은 기술 섹션과 푸터) · 그래프 막대 성장 · 툴팁 · 언어 전환 · 메뉴 · 댓글(giscus) |
| 시스템 바 · 홈 모션 | 모든 페이지 맨 위의 검은 띠(`_layouts/default.html`의 `.sysbar`)는 회사 이름과 네 제품의 현재 상태(개발 중 · 정식 출시 전 · 공개)를 같은 비중으로 보여 줍니다. 제품 상태가 바뀌면 이 띠와 홈의 상황 행 · 제품 카드 배지를 함께 고칩니다. 홈 모션은 `assets/js/home.js`: `data-typed`가 붙은 줄은 글자를 하나씩 내보내고(타이밍은 CSS의 `--i` · `--tick`), `data-drift`가 붙은 띠는 옆으로 흐르며 스크롤 속도에 맞춰 빨라집니다. 모션 줄이기 설정이나 스크립트가 없으면 전부 정지된 완성 화면으로 보입니다 |
| `assets/deck/` | 투자자 섹션(`#investors`)에 올린 문서. Portwright는 「문서표준」 양식의 제품 소개서(보안 등급 공개, 2026-12-24)를 `Portwright_Product_Brief_KO.pdf` · `Portwright_Product_Brief_EN.pdf`로 올리고, 새 판이 나오면 같은 이름으로 덮어씁니다. 예전 `Team_PJ_Portwright_Short_Deck.pdf` 주소는 이미 공유된 링크가 깨지지 않게 영문 제품 소개서로 바꿔 두었습니다. 보안 등급이 대외비인 문서는 여기에 올리지 않습니다 |
| 푸터 빌드 표시 | 푸터 맨 아래에 사이트를 빌드한 시각과 커밋(`site.github.build_revision`)이 찍힙니다 |

## 게시판 관리 (로그인한 사람만)

DB·서버 없이 **이 저장소 자체가 게시판**입니다. 글은 `_posts/`의 마크다운 파일이고, 저장할 때마다 커밋이 하나 생깁니다.

### 사이트에서 로그인 — `/admin/`

1. 사이트 맨 아래 **로그인** (또는 `/admin/`) → 아이디 `pj.korea` · 비밀번호로 로그인
2. 목록에서 **수정 / 삭제** → GitHub 편집 화면이 열립니다 → **Commit changes**
3. **새 글** → 제목·요약·날짜·본문(EN/KO)을 쓰고 **GitHub에서 저장** → 내용이 채워진 GitHub 새 파일 화면에서 **Commit changes** (글이 길면 자동 입력 대신 클립보드에 복사됨)
4. **사진 올리기** → `assets/board/`에 업로드 → 본문에 `![](/assets/board/파일이름.png)`

저장은 1~2분 뒤 사이트에 반영됩니다. 로그인한 탭에서는 게시판에 *새 글*, 글 페이지에 *수정* 버튼이 보입니다.

> 사이트의 아이디·비밀번호는 **관리 화면을 보여 주는 문**일 뿐이고, 실제 저장 권한은 GitHub가 확인합니다(TEAM-PJ-LAB 저장소 쓰기 권한이 있는 GitHub 계정만 저장 가능, 그 외 계정은 저장소에 아무것도 바뀌지 않음). 그래서 토큰·서버·DB가 필요 없습니다. 비밀번호를 바꾸려면 `assets/js/admin.js`의 `GATE`를 `sha256("team-pj-admin:아이디:비밀번호")` 값으로 바꿉니다.

### 다른 방법

- **Pages CMS** — https://app.pagescms.org 에서 GitHub 계정으로 로그인 → `TEAM-PJ-LAB/TEAM-PJ-LAB.github.io` → **Board**
- **GitHub에서 직접** — `_posts/`에 `YYYY-MM-DD-주소.md` 파일을 추가합니다.

```markdown
---
title: "글 제목"
description: "목록에 보일 한 줄 요약"
---

본문 (마크다운)
```

목록과 글 제목을 한국어로도 보이게 하려면 front matter에 `title_ko`, `description_ko`를 추가합니다(없으면 `title`, `description`이 두 언어 모두에 쓰입니다). 한국어/영어를 함께 쓰려면 본문을 `<div class="en" markdown="1">` … `</div>`, `<div class="ko" markdown="1">` … `</div>`로 감싸면 사이트의 KO/EN 버튼에 맞춰 바뀝니다 (`/admin/`의 새 글 화면은 이 형식을 자동으로 만듭니다).

### 댓글

- 방문자는 GitHub 계정으로 로그인해 댓글을 남깁니다 (giscus).
- 댓글은 이 저장소의 **Discussions → Announcements**에 글마다 하나씩 쌓입니다.
- 조직 관리자는 Discussions에서 댓글 **숨기기 · 삭제 · 잠금(댓글 막기)** 을 할 수 있습니다.

### 회사 공용 관리자 계정

`pj.southkorea@gmail.com`으로 GitHub 계정을 만들어 TEAM-PJ-LAB 조직에 추가하면, 그 계정 하나로 글과 댓글을 모두 관리할 수 있습니다. 비밀번호는 GitHub 로그인 화면에만 입력하고, 이 저장소나 코드에는 절대 넣지 않습니다.

## Language

우측 상단 `KO / EN` 토글로 전환합니다. 선택은 브라우저에 저장되고, `?lang=en` · `?lang=ko` 로 바로 열 수도 있습니다. 첫 방문 시에는 브라우저 언어를 따릅니다.

## Local preview

```bash
python3 -m http.server 5173
```

브라우저에서 http://localhost:5173 을 엽니다.
