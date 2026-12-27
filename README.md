# TeamPJ — Software & Ventures

TeamPJ 공식 웹사이트 · https://team-pj-lab.github.io (한국어 / English)

TeamPJ는 소프트웨어를 중심으로 다양한 사업을 설계하고 운영하는 회사입니다. PJ는 **Pioneering Journey**의 약자입니다.

- **CEO** 정우진 (Jung Woojin) · **CTO** 박부건 (Park Bugeon) · **CCO**(Chief Communications Officer) 이언석 (Lee Eonseok)
- **Contact** — pj.southkorea@gmail.com (대외 연락: 이언석)

## Stack

GitHub Pages가 Jekyll로 빌드합니다. 공통 틀은 `_layouts/default.html` 하나이고, 페이지는 그 틀을 공유합니다.

| | |
|---|---|
| `index.html` | 홈. 히어로(회사 한 줄 소개 + 주력 제품 Portwright가 하는 일, 제품 색인) · 스크롤 3D 필름(`assets/js/film.js`) · Portwright 무대(held-out 세트 수치, 릴리스 전체 결과, 테스트 로그) · 제품 카드(Interlock · CISS · Frontling) · 회사 소개 · 기술 · 실적 요약 · 소식 · 팀 · 투자자 · 연락처. 홈의 Portwright 수치는 손으로 적지 않습니다: held-out 수치는 `/live/data/portwright.json`, 테스트 로그는 제품 사이트의 `progress.json`을 볼 때마다 읽고, 릴리스 전체 결과(`_includes/portwright-release.html`)만 제품 사이트 수치(2026-12-24 제품 소개서 기준)를 옮겨 적은 것이라 제품 사이트와 함께 고칩니다. 홈 실적(`#achievements`)은 TeamPJ 이름으로 받은 상만 보여 주고 실적 페이지로 연결 |
| `track-record/index.html` | 실적 (TeamPJ 이름으로 받은 상 · 선정 · 구성원 개인 수상 · 제품 수치). 수상을 추가하면 홈 실적에도 같은 항목을 넣습니다 |
| `frontling/index.html` | Frontling 소개 (개발 중 · 왜 · 작동 방식 · 힌트 사다리 · 학생이 얻는 것 · 현황 · 파일럿 문의). 아이콘은 `_includes/frontling-logo.html`, 마일스톤 그림은 `_includes/frontling-trail.html` |
| `portwright/index.html` | Portwright 소개 (릴리스 전체 결과 · 숫자 띠 · 작동 방식 · 출력 예시 · 실험 결과와 테스트 로그 · CRA에서 맡는 부분 · 현재 상태 · 문의). 수치와 현재 상태는 제품 전용 사이트(`TEAM-PJ-LAB/portwright-site`, https://team-pj-lab.github.io/portwright-site/)와 같아야 하며, 그 사이트가 바뀌면 여기도 함께 고칩니다. 사례 그림은 `_includes/portwright-log.html`, 출력 예시는 `_includes/portwright-scan.html`(초기 엔진 0.37.0으로 만든 실제 스캔 1회), 릴리스 전체 결과는 `_includes/portwright-release.html`(홈 · `/results/`와 공유), 테스트 로그는 `_includes/portwright-testlog.html` |
| 제품 페이지 공통 틀 | 4개 제품 페이지(Portwright · Frontling · Interlock · CISS)는 같은 다섯 덩어리 구성입니다: ① 홈의 Portwright 무대와 같은 검은 배경 위에 제품 이름을 크게(`.pp-hero__name`), 그 아래 제목 한 줄과 설명 · 버튼(`.pp-hero__row` · `.pp-hero__side`), 큰 제품 화면(`.pp-hero` · `.pp-shot` · `.win`) ② 큰 제목 없는 숫자 띠(`.pp-strip`) ③ 기능 2~3줄, 기능마다 그 기능의 실제 화면을 좌우 번갈아(`.pp-feats` · `.pp-feat` · `.pp-feat--flip`) ④ 실험 결과(있는 제품만, 긴 설명은 접기 `.pp-more`) ⑤ 현재 상태 카드(만든 것 · 한계 · 다음 할 일). 맨 아래 문의 띠(`.cta`)는 홈의 문의 섹션과 같은 주황 바탕입니다. 화면 속 내용은 실제 출력 · 스크린샷만 씁니다: Portwright는 `sample/rpi-6.12` 스캔 파일, Interlock은 데모 영상 속 대시보드 문구, CISS · Frontling은 각 사이트의 실제 화면(`assets/ciss/`, `assets/frontling/`) |
| `apps/index.html` | Interlock 섹션 (소개 · 작동 방식 · 실험 결과 · 현황 · 업데이트 기록 · 사용 문의) |
| `_includes/charts/` | 실험 결과 막대그래프 (E4 · E11 · E11 시나리오별 · E8 · E6 · Portwright). 홈과 `/results/`에서 씀. 수치는 각 실험 페이지의 공개 값 그대로 |
| `live/index.html` · `assets/js/live.js` | 실시간 평가 수치 (`/live/`). `live/data/*.json`(schema 1)을 모두 읽어 제품별 KPI · 막대 · 추이 · 표를 그립니다. 한국어 화면에서는 영어로 들어오는 이름표만 한국어로 바꿔 보여 줍니다(`live.js`의 `KO_NAME` · `koText`: 예 General coding agent → 범용 코딩 에이전트, 100 tasks → 태스크 100건). 숫자는 건드리지 않습니다. 추이 그래프는 화면 너비에 맞춰 1단위가 약 1px이 되게 그려서 축 글자가 주변 글자와 같은 크기로 보입니다. 이 JSON은 손으로 고치지 않습니다: 각 제품 저장소의 워크플로가 결과가 바뀔 때 계산해 커밋합니다 (Portwright: `scripts/evidence_export.py` · Interlock: `yc` 저장소의 `experiments/live_export.py`, 둘 다 `.github/workflows/live-results.yml`). 새 제품은 자기 JSON을 `live/data/`에 올리면 탭이 생깁니다 |
| `board/index.html` | 게시판 목록 |
| `_posts/` | 게시글 (마크다운) |
| `admin/index.html` · `assets/js/admin.js` | 게시판 관리자 로그인 · 새 글 작성 (서버·DB·토큰 없음) |
| `_layouts/` | 공통 틀(`default.html`)과 글 틀(`post.html`) |
| `assets/css/style.css` · `assets/js/main.js` | 흰 바탕 · 검정 · 로고 주황(`--brand`) 기반에 테크 레이어(파일 끝의 "Tech layer" 블록: 시스템 바, JetBrains Mono 라벨 `--mono`, 설계도 격자, 번호 붙은 섹션, 모서리 괄호 카드, 검은 기술 섹션과 푸터) · 그래프 막대 성장 · 툴팁 · 언어 전환 · 메뉴 · 댓글(giscus) · Portwright 테스트 로그 읽기. `main.js`는 한국어 줄바꿈도 다듬습니다: 닫는 괄호 뒤에 조사가 오면(예: "(CRA)이") 그 사이에서 줄이 끊기지 않게 보이지 않는 단어 결합 문자(U+2060)를 넣습니다. 파일 끝의 "One system (v4)" 블록이 안쪽 페이지를 홈과 같은 언어로 맞춥니다: 제품 페이지의 검은 무대, 모든 제목의 굵기(800), 주황 문의 띠, 팀 명단(`.tm`)과 사진 처리(흑백, 올리면 컬러), 읽기 규칙(제목은 `text-wrap: balance`, 본문은 `pretty`, 두세 줄짜리 설명은 `balance`, 캡션 줄 길이 제한). 글자 규칙(v4.1 · v4.2 블록): 고정 글자 크기는 12 · 13 · 14 · 15 · 16 · 17 · 18 · 20 · 22 · 24 · 30 · 32 · 36 · 44px만 쓰고 굵기는 400 · 500 · 600 · 700 · 800만 씁니다(반 픽셀 크기나 650 같은 굵기는 넣지 않습니다). 여러 줄로 읽는 글은 한 줄이 약 40em을 넘지 않게 `max-width`로 묶습니다(게시판 본문 38em, 실험 페이지 본문 · 연혁 · 릴리스 노트 40em, 캡션과 주석 42em). 표 · 그래프 · 화면 그림은 단 전체 너비를 그대로 씁니다. `main.js`는 두 가지를 더 합니다: 링크 끝의 화살표(↗ · →)가 혼자 다음 줄로 넘어가지 않게 앞 낱말과 붙이고, `balance`가 듣지 않는 일곱 줄 이상의 글은 `pretty`로 바꿔 마지막 줄에 낱말 하나만 남지 않게 합니다. 문의 띠의 메일 주소와 복사 버튼은 `.cta__pair`로 묶어 함께 줄바꿈합니다 |
| 시스템 바 · 테스트 로그 | 모든 페이지 맨 위의 검은 띠(`_layouts/default.html`의 `.sysbar`)와 `[data-testlog]` 목록은 `main.js`가 제품 사이트의 `/portwright-site/progress.json`을 읽어 채웁니다. 그 로그에 항목을 추가하면 이 사이트에도 다음 방문부터 보입니다. 여기에는 아무것도 적지 않습니다 |
| `assets/deck/` | 투자자 섹션(`#investors`)에 올린 문서. Portwright는 「문서표준」 양식의 제품 소개서(보안 등급 공개, 2026-12-24)를 `Portwright_Product_Brief_KO.pdf` · `Portwright_Product_Brief_EN.pdf`로 올리고, 새 판이 나오면 같은 이름으로 덮어씁니다. 예전 `Team_PJ_Portwright_Short_Deck.pdf` 주소는 이미 공유된 링크가 깨지지 않게 영문 제품 소개서로 바꿔 두었습니다. 보안 등급이 대외비인 문서는 여기에 올리지 않습니다 |
| 팀 사진 | 홈의 팀 명단은 가슴 위 구도의 4:5 사진을 씁니다(`assets/founders/*-card.jpg`, 박부건은 `park-bugeon.jpg`). 새 사진을 넣을 때도 같은 구도로 잘라 주세요. 색은 CSS가 흑백으로 맞춥니다 |
| 홈 3D 필름 길이 | 히어로 뒤 이야기 구간은 `assets/js/film.js`의 재생 비율(넓은 화면 0.8, 좁은 화면 0.72)만큼 짧은 스크롤로 재생됩니다. `style.css`의 `.hm-film__track` 높이(548vh · 507vh)는 이 비율에 맞춘 값이라 함께 바꿉니다 |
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
