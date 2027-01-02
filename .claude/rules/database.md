---
paths:
  - "apps/api/**"
---

# 테이블 컨벤션

테이블을 만들거나 고칠 때 아래 시각 컬럼을 맞춘다. 마이그레이션은 `apps/api/src/database.ts`에 있다.

| 컬럼 | 넣는 테이블 | 타입 |
| --- | --- | --- |
| `created_at` | 모든 테이블 (`migrations` 제외) | `CREATED_AT` 상수 |
| `updated_at` | 행을 만든 뒤 고칠 수 있는 테이블 | `UPDATED_AT` 상수 |
| `deleted_at` | 지운 행을 되살리거나 기록으로 남겨야 하는 테이블 | `DATETIME(3) NULL` |

- 시각은 모두 한국 시간(KST) `DATETIME(3)`으로 저장한다. DB를 직접 열어 봐도 알아볼 수 있게 하기 위해서다.
  숫자나 UTC로 저장하지 않는다
- `created_at`과 `updated_at`은 DB가 채운다. 쿼리에서 직접 넣지 않는다.
  `updated_at`은 값이 실제로 바뀐 행에서만 바뀐다
- 코드에서 시각을 넘길 때는 `Date`를, SQL에서 지금 시각이 필요하면 `NOW(3)`을 쓴다. 연결 설정이 둘 다 한국 시간으로 맞춘다
- 다른 도구로 접속하면 `NOW()`가 UTC일 수 있다. 직접 고치기 전에 `SET time_zone = '+09:00'`을 실행한다

## deleted_at

- 개인정보는 `deleted_at`으로 숨기지 않고 행을 지운다. 개인정보 처리방침에 탈퇴하면 바로 지운다고 적혀 있다.
  그래서 `users`, `sessions`, `word_progress`, `level_position`에는 없다
- `deleted_at`이 있는 테이블을 읽을 때는 `deleted_at IS NULL`을 조건에 넣는다
- 유일 키가 있으면, 지운 행이 같은 값을 다시 넣는 것을 막지 않는지 확인한다

## 비슷한 이름

`level_position`의 `changed_at`은 `updated_at`과 다르다. 사용자가 기기에서 그 단어를 본 시각이고, 마지막으로 본
급수를 찾는 데 쓴다. `updated_at`은 서버가 행을 고친 시각이다.
