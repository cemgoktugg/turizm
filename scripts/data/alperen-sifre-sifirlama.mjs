// Alperen'in panel şifresini ALPEREN_PASSWORD ortam değişkenine BİR KEZ zorla sıfırlar
// (kendi şifresini belirlemiş olsa bile). Bir kez çalışır; bkz. scripts/data-updates.mjs.
// - Girişte "alperen" yazınca açılan hesap sıfırlanır; böyle bir hesap yoksa alperen@ hesabına
//   kullanıcı adı verilir, o da yoksa hesap açılır.
// - Şifre geçici sayılır: Alperen ilk girişte kendi şifresini belirler; açık oturumları kapanır.
// - Değişken boş ya da zayıfsa hata verir: güncelleme geri alınır, bir sonraki açılışta yeniden denenir.
import bcrypt from "bcryptjs";

const EMAIL = "alperen@nemiraturizm.com";
const USERNAME = "alperen";

const isWeak = (p) => p.length < 10 || !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(p) || !/\d/.test(p);

export const alperenSifreSifirlama = {
  id: "alperen-sifre-sifirlama-2026-12",
  /** @param {import("@prisma/client").Prisma.TransactionClient} tx */
  async run(tx) {
    const password = process.env.ALPEREN_PASSWORD ?? "";
    if (isWeak(password)) {
      throw new Error("ALPEREN_PASSWORD boş ya da zayıf (en az 10 karakter, harf ve rakam); şifre sıfırlanmadı.");
    }
    const hash = await bcrypt.hash(password, 12);
    const user =
      (await tx.user.findUnique({ where: { username: USERNAME } })) ?? (await tx.user.findUnique({ where: { email: EMAIL } }));

    const saved = user
      ? await tx.user.update({
          where: { id: user.id },
          data: { username: USERNAME, password: hash, passwordChangedAt: null, tokenVersion: { increment: 1 } },
        })
      : await tx.user.create({
          data: { name: "Alperen Gültekin", email: EMAIL, username: USERNAME, password: hash, role: "STAFF" },
        });

    await tx.activityLog.create({
      data: {
        userName: "Sistem",
        entity: "User",
        entityId: saved.id,
        detail: `${saved.name} hesabının şifresi sıfırlandı (geçici şifre, kullanıcı adı: ${USERNAME})`,
      },
    });
    return [`${saved.email} ${user ? "şifresi sıfırlandı" : "hesabı açıldı"} (kullanıcı adı: ${USERNAME}, geçici şifre)`];
  },
};
