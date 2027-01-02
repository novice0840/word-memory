import { randomUUID } from "node:crypto";
import { expect, test as base, type Page } from "@playwright/test";

// 브라우저 컨텍스트는 쿠키와 저장소를 나눠 쓰지 않으므로 서로 다른 기기와 같다
const test = base.extend<{ phone: Page; laptop: Page; account: string }>({
  phone: async ({ browser }, use) => {
    const context = await browser.newContext();
    await use(await context.newPage());
    await context.close();
  },
  laptop: async ({ browser }, use) => {
    const context = await browser.newContext();
    await use(await context.newPage());
    await context.close();
  },
  // 테스트끼리 진도가 섞이지 않게 계정을 매번 새로 만든다
  // eslint-disable-next-line no-empty-pattern
  account: async ({}, use) => use(randomUUID()),
});

const expectMemorized = (page: Page, count: number, timeout?: number) =>
  expect(page.getByRole("progressbar", { name: "N5 외운 단어" })).toHaveAttribute(
    "aria-valuenow",
    String(count),
    { timeout }
  );

/** 다른 기기에서 보낸 진도가 올 때까지 첫 화면을 다시 연다 */
const expectMemorizedAfterOpening = (page: Page, count: number) =>
  expect(async () => {
    await page.goto("/");
    await expectMemorized(page, count, 1000);
  }).toPass({ timeout: 20_000 });

const login = async (page: Page, account: string) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Google로 로그인" }).click();
  await page.getByLabel("계정").fill(account);
  await page.getByRole("button", { name: "계속" }).click();
  await page.waitForURL("/");
};

/** 지금 보는 단어를 외우고, 외운 단어가 total개가 됐는지 본다 */
const memorize = async (page: Page, total: number) => {
  await page.getByRole("button", { name: "암기 완료" }).click();
  await expectMemorized(page, total);
};

test("로그인하기 전에 외운 단어가 다른 기기에도 나온다", async ({ phone, laptop, account }) => {
  await phone.goto("/words/N5");
  await memorize(phone, 1);
  await memorize(phone, 2);
  await login(phone, account);
  await expectMemorized(phone, 2);

  await login(laptop, account);
  await expectMemorizedAfterOpening(laptop, 2);
});

test("한 기기에서 외운 단어가 다른 기기에도 나온다", async ({ phone, laptop, account }) => {
  await login(phone, account);
  await login(laptop, account);
  await phone.goto("/words/N5");
  await memorize(phone, 1);
  await memorize(phone, 2);
  await expectMemorizedAfterOpening(laptop, 2);

  await laptop.goto("/words/N5");
  await memorize(laptop, 3);
  await expectMemorizedAfterOpening(phone, 3);
});

test("연결이 끊긴 동안 외운 단어를 다시 연결되면 합친다", async ({ phone, laptop, account }) => {
  await login(phone, account);
  await login(laptop, account);
  await phone.goto("/words/N5");
  await memorize(phone, 1);
  await expectMemorizedAfterOpening(laptop, 1);

  await phone.context().setOffline(true);
  // 보내려다 실패한 뒤에 연결해야, 미뤄 둔 전송이 아니라 다시 연결될 때의 동기화를 확인한다
  const failed = phone.waitForEvent("requestfailed", (request) =>
    request.url().endsWith("/progress")
  );
  await memorize(phone, 2);
  await failed;
  // 휴대폰이 외운 2번 단어는 건너뛰고 3번 단어를 외운다
  await laptop.goto("/words/N5");
  await laptop.getByRole("button", { name: "다시 외우기" }).click();
  await memorize(laptop, 2);

  await phone.context().setOffline(false);
  await expectMemorizedAfterOpening(laptop, 3);
  await expectMemorizedAfterOpening(phone, 3);
});

test("한 기기에서 초기화하면 다른 기기에서도 지워진다", async ({ phone, laptop, account }) => {
  await login(phone, account);
  await login(laptop, account);
  await phone.goto("/words/N5");
  await memorize(phone, 1);
  await expectMemorizedAfterOpening(laptop, 1);

  await laptop.getByRole("button", { name: "설정" }).click();
  await laptop.getByRole("button", { name: "N5 초기화" }).click();
  await laptop.getByRole("button", { name: "초기화", exact: true }).click();
  // 설정 창이 열려 있는 동안에는 뒤의 화면을 읽을 수 없다
  const settings = laptop.getByRole("dialog", { name: "설정" });
  await settings.getByRole("button", { name: "닫기" }).click();
  await expectMemorized(laptop, 0);
  await expectMemorizedAfterOpening(phone, 0);
});
