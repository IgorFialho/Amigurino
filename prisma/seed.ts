import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  const email = (process.env.ADMIN_EMAIL || "admin@amigurino.com.br").toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "amigurino123";

  await db.user.upsert({
    where: { email },
    update: { role: "ADMIN" },
    create: { name: "Admin Amigurino", email, role: "ADMIN", passwordHash: await bcrypt.hash(password, 10) },
  });
  console.log(`✔ Admin: ${email}`);

  // Só cria o catálogo de exemplo se a loja estiver vazia
  if ((await db.product.count()) > 0) {
    console.log("• Já existem produtos — catálogo de exemplo não foi criado.");
    return;
  }

  const cats = [
    { name: "Bichos da floresta", slug: "bichos-da-floresta", position: 1, description: "Preguiças, raposas, ursinhos e toda a turma do mato." },
    { name: "Para bebês", slug: "para-bebes", position: 2, description: "Naninhas e chocalhos macios, seguros para os pequenos." },
    { name: "Fofuras de bolso", slug: "fofuras-de-bolso", position: 3, description: "Chaveiros e mini amigurumis pra levar pra todo lado." },
  ];
  const created = await Promise.all(cats.map((c) => db.category.create({ data: c })));
  const [floresta, bebes, bolso] = created;

  const products = [
    {
      name: "Preguiça Caramelo",
      slug: "preguica-caramelo",
      description:
        "A mais tranquila da turma! Feita em fio de chenille super macio, com carinha creme bordada e topetinho charmoso.\n\nPerfeita pra abraçar no sofá, decorar o quarto ou presentear quem vive no seu próprio ritmo.",
      priceCents: 18990,
      compareAtCents: 21990,
      stock: 3,
      featured: true,
      size: "35 cm de altura",
      materials: "Fio de chenille, olhos com trava de segurança, fibra siliconada",
      categoryId: floresta.id,
      image: "/images/preguica.png",
    },
    {
      name: "Raposinha Outono",
      slug: "raposinha-outono",
      description: "Raposinha de rabo felpudo e cachecol tricotado. Feita sob encomenda nas cores que você escolher.",
      priceCents: 15990,
      madeToOrder: true,
      productionDays: 12,
      featured: true,
      size: "28 cm",
      materials: "Fio de algodão, fibra siliconada",
      categoryId: floresta.id,
    },
    {
      name: "Naninha Coelhinho",
      slug: "naninha-coelhinho",
      description: "Naninha com cabeça de coelhinho e mantinha em crochê. Sem peças soltas: ideal para bebês desde o nascimento.",
      priceCents: 12990,
      stock: 5,
      featured: true,
      size: "30 × 30 cm",
      materials: "Fio de algodão antialérgico, olhos bordados",
      categoryId: bebes.id,
    },
    {
      name: "Chaveiro Polvinho",
      slug: "chaveiro-polvinho",
      description: "Um polvinho de bolso pra deixar a mochila mais feliz. Escolha a cor favorita!",
      priceCents: 3990,
      stock: 12,
      featured: true,
      size: "8 cm",
      materials: "Fio de algodão, argola metálica",
      categoryId: bolso.id,
    },
    {
      name: "Ursinho Mel",
      slug: "ursinho-mel",
      description: "Ursinho clássico com focinho creme e gravatinha. Daqueles que acompanham a vida inteira.",
      priceCents: 16990,
      madeToOrder: true,
      productionDays: 10,
      size: "32 cm",
      materials: "Fio de chenille, olhos com trava de segurança",
      categoryId: floresta.id,
    },
    {
      name: "Chocalho Nuvem",
      slug: "chocalho-nuvem",
      description: "Chocalho em formato de nuvem sorridente com guizo interno protegido. Estimula os sentidos do bebê.",
      priceCents: 6990,
      stock: 2,
      size: "12 cm",
      materials: "Fio de algodão antialérgico, guizo encapsulado",
      categoryId: bebes.id,
    },
  ];

  for (const { image, ...p } of products) {
    await db.product.create({
      data: {
        ...p,
        status: "PUBLISHED",
        ...(image ? { images: { create: [{ url: image, alt: p.name, position: 0 }] } } : {}),
      },
    });
  }
  console.log(`✔ ${created.length} categorias e ${products.length} produtos de exemplo`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
