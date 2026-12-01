# 이루리 비서실 · 모바일 현황판 (PWA)

하루의 일을 한 화면에 모은 **모바일 현황판 + 합동 비서실**입니다.
휴대폰에서 **홈 화면에 추가**하면 앱처럼 열리고, 현황판 데이터는 `data/status.json` 하나만 바꿔 커밋하면 자동으로 갱신됩니다.

```
index.html              ← 화면 전체 (HTML/CSS/JS 단일 파일, 빌드 없음)
manifest.webmanifest    ← PWA 매니페스트 (이름·아이콘·standalone)
sw.js                   ← 서비스 워커 (앱 셸 캐시 + status.json 네트워크 우선)
data/status.json        ← 현황판 데이터 (요약·카드·일정)
assets/                 ← 배너 이미지, 앱 아이콘(192/512/apple-touch)
.nojekyll               ← GitHub Pages가 파일을 그대로 서빙
```

> **이 저장소는 공개 저장소입니다.** 그래서 `data/status.json`은 비식별 예시 데이터만 담은 빈 템플릿으로 두고,
> 거래처명·담당자·연락처·개인 일정 같은 실제 업무 데이터는 저장소에 올리지 않습니다.

---

## 1. 화면 구성

| 탭 | 내용 |
| --- | --- |
| 🏠 **홈** | 히어로 배너(난이 + 말풍선 브리핑) · 4칸 요약(`진행 업무`/`공고·입찰`/`예약·당첨`/`대기 확인`) · 현황판 4개 카드(📢 나라장터 공고 · ⏰ 예약·당첨 확인 · 📄 메일·서류 확인 · 💬 합동 비서실) · 각 카드 `상세 보기` |
| 📅 **일정** | 다가오는 일정·예약 타임라인. `전체 / 예약·당첨 / 공고 마감 / 회신·서류 / 결제` 필터, D-day 표시 |
| ✅ **체크** | 합동 비서실 — 자리(데스크) · 공용 업무 보드 · 합동 채팅 · 내 자리(PIN 프라이버시) |

- 상단 헤더: 주황색 `ㄴ` 아이콘 + **이루리 비서실** + `● LIVE · MM.DD` 배지(비서실 실시간 연결 상태)
- 하단 고정 탭바로 세 화면을 오갑니다. 카드의 `비서실 열기`를 누르면 바로 체크 탭으로 이동합니다.

---

## 2. 현황판 갱신 — `data/status.json`만 고치면 됩니다

```bash
# 1) 최신 파일 받기
git pull
# 2) data/status.json 수정 (아래 구조)
# 3) 커밋·푸시 → GitHub Pages 반영 (1분 내)
git add data/status.json && git commit -m "현황판 갱신" && git push
```

```jsonc
{
  "schema": 1,
  "updatedAt": "2026-12-02T07:20:00+09:00",   // 홈 하단 "현황판 업데이트" 표시
  "brief": "난이 말풍선에 들어갈 한 줄",
  "summary": [ { "key": "tasks", "label": "진행 업무", "value": 0, "tone": "orange" }, … ],
  "cards": [
    {
      "id": "bids",                  // bids | raffle | mail | office
      "emoji": "📢",
      "title": "나라장터 공고",
      "tone": "orange",              // orange | green | blue | violet
      "badge": "예시",
      "intro": "상세 시트 상단 설명",
      "items": [
        { "title": "…", "meta": "기관 · 금액", "due": "마감일",
          "tag": "예시", "code": "…", "detail": "…", "url": "https://…" }
      ]
    }
  ],
  "schedule": [
    { "date": "YYYY-MM-DD", "time": "HH:MM", "kind": "raffle", "title": "…", "meta": "…" }
    // kind: raffle | bid | doc | money | deadline
  ]
}
```

- 카드에는 **앞 3건**만 보이고 나머지는 `상세 보기`에 들어갑니다.
- `summary`의 `진행 업무` 숫자는 비서실 보드와 연결돼 있으면 **보드 실제 값**으로 덮어씁니다.
- 네트워크가 끊기거나 파일이 없으면 `index.html`에 내장된 같은 내용의 기본값으로 표시됩니다(빈 화면이 되지 않음).

---

## 3. PWA (홈 화면에 추가)

- `manifest.webmanifest`: `standalone`, 아이콘 192/512, `start_url=./?src=pwa`
- iOS: `apple-mobile-web-app-capable`, `apple-touch-icon` 포함 → **공유 → 홈 화면에 추가**
- Android: **메뉴 → 앱 설치 / 홈 화면에 추가**
- `sw.js`: 첫 방문 때 앱 셸을 캐시해 두고, `index.html`·`data/status.json`은 **네트워크 우선**(온라인일 때 항상 최신), 오프라인일 때만 캐시 사용.

---

## 4. 합동 비서실 (기존 기능 유지)

| 데이터 | 공개 범위 | 저장 위치 |
| --- | --- | --- |
| 이름 · 역할 · 상태(대기중/작업중/감시중) · 접속 여부 | 비서실 전원 | 방 문서 `members` |
| 공용 업무 보드 · 합동 채팅 | 비서실 전원 | 방 문서 `tasks`, `messages` |
| 자리 개인 메모 | **소유자만** | 기본: 이 브라우저 localStorage / PIN 잠금 시 방에 **암호문만**(`members[].desk.vault`) |

- 실시간: 쓰기 직후 `ntfy.sh` 공개 토픽으로 신호를 보내고, 화면은 SSE로 즉시 다시 읽습니다. 4초 폴링이 안전망입니다.
- PIN 잠금: **PBKDF2-SHA256(210,000회) → AES-GCM 256**. PIN은 어디에도 저장되지 않아 잊으면 복구되지 않습니다.
- 연결은 초대 링크(`…/#room=<방 ID>&key=<쓰기 키>`)로 한 번 열면 그 기기에 기억됩니다. 링크에 쓰기 키가 들어 있으므로 **공개 저장소 파일에는 키를 넣지 않았습니다.**
- 방 문서는 공개 읽기 저장소입니다. 전화번호·이메일·거래처 기밀은 보드·채팅에 쓰지 마세요.

### 피클(AI)에서 읽고 쓰기

```bash
curl -s https://jsonstorage.com/<방 ID> -o room.json
curl -X PUT https://jsonstorage.com/<방 ID> \
  -H "Content-Type: application/json" -H "X-Bin-Key: <쓰기 키>" --data-binary @room.json
```

---

## 5. 배포

```bash
git add index.html README.md manifest.webmanifest sw.js data assets .nojekyll
git commit -m "비서실 페이지 업데이트"
git push origin main
```

GitHub Pages(**Settings → Pages → Deploy from a branch → main / root**)가 켜져 있으면 1~2분 뒤
https://gyulee87.github.io/Gyulee/ 에 반영됩니다.

> 서비스 워커 캐시는 새로 배포하면 자동으로 갱신되지만, 이미 홈 화면에 추가한 경우
> 한 번 앱을 완전히 닫았다 열면 최신 버전이 적용됩니다.
