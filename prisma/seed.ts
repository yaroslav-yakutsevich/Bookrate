import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient, type LibraryStatus } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const ADMIN_PASSWORD = "Admin123!";
const USER_PASSWORD = "Password123!";

/** language = the language the author writes in (used to favour Russian-language authors in "popular"). */
const authors = [
  { key: "orwell", name: "Джордж Оруэлл", language: "en", biography: "Английский писатель и публицист (1903–1950). Известен антиутопией «1984» и сатирической повестью «Скотный двор»." },
  { key: "huxley", name: "Олдос Хаксли", language: "en", biography: "Английский писатель и мыслитель (1894–1963). Автор романа «О дивный новый мир» об обществе, где счастье подменено потреблением и контролем." },
  { key: "bradbury", name: "Рэй Брэдбери", language: "en", biography: "Американский писатель (1920–2012), работавший в жанрах фантастики, фэнтези и ужасов. Автор романа «451 градус по Фаренгейту»." },
  { key: "herbert", name: "Фрэнк Герберт", language: "en", biography: "Американский писатель-фантаст (1920–1986), создатель цикла «Дюна» о политике, экологии и религии в далёком будущем." },
  { key: "asimov", name: "Айзек Азимов", language: "en", biography: "Американский писатель-фантаст и популяризатор науки (1920–1992). Автор циклов «Основание» и «Роботы»." },
  { key: "lem", name: "Станислав Лем", language: "pl", biography: "Польский писатель-фантаст и философ (1921–2006). Известен романом «Солярис» о границах человеческого познания." },
  { key: "marquez", name: "Габриэль Гарсиа Маркес", language: "es", biography: "Колумбийский писатель (1927–2014), лауреат Нобелевской премии по литературе, один из главных представителей магического реализма." },
  { key: "tolkien", name: "Дж. Р. Р. Толкин", language: "en", biography: "Английский писатель и филолог (1892–1973), создатель Средиземья и автор «Хоббита» и «Властелина колец»." },
  { key: "atwood", name: "Маргарет Этвуд", language: "en", biography: "Канадская писательница и поэтесса. Её роман «Рассказ служанки» стал одной из самых известных современных антиутопий." },
  { key: "dostoevsky", name: "Фёдор Достоевский", language: "ru", biography: "Русский писатель (1821–1881), один из главных авторов психологического романа. Среди работ — «Преступление и наказание» и «Братья Карамазовы»." },
  { key: "tolstoy", name: "Лев Толстой", language: "ru", biography: "Русский писатель (1828–1910), автор романов «Война и мир» и «Анна Каренина»." },
  { key: "bulgakov", name: "Михаил Булгаков", language: "ru", biography: "Русский писатель (1891–1940). Главный роман «Мастер и Маргарита» был опубликован уже после его смерти." },
  { key: "gogol", name: "Николай Гоголь", language: "ru", biography: "Русский писатель (1809–1852), автор поэмы «Мёртвые души» и комедии «Ревизор»." },
  { key: "pushkin", name: "Александр Пушкин", language: "ru", biography: "Русский поэт и писатель (1799–1837), создатель романа в стихах «Евгений Онегин»." },
  { key: "chekhov", name: "Антон Чехов", language: "ru", biography: "Русский писатель и драматург (1860–1904), мастер короткого рассказа; автор повести «Палата № 6» и пьесы «Вишнёвый сад»." },
  { key: "zamyatin", name: "Евгений Замятин", language: "ru", biography: "Русский писатель (1884–1937), автор романа «Мы», который считается предтечей антиутопий XX века." },
  { key: "strugatsky", name: "Аркадий и Борис Стругацкие", language: "ru", biography: "Советские писатели-фантасты, братья Аркадий (1925–1991) и Борис (1933–2012). Среди известных книг — «Пикник на обочине»." },
  { key: "alexievich", name: "Светлана Алексиевич", language: "ru", biography: "Белорусская писательница и журналист, пишет на русском языке. Лауреат Нобелевской премии по литературе 2015 года." },
  { key: "mccarthy", name: "Cormac McCarthy", language: "en", biography: "Американский писатель (1933–2023), мастер сурового, лаконичного письма. За роман «The Road» получил Пулитцеровскую премию." },
  { key: "gibson", name: "William Gibson", language: "en", biography: "Американо-канадский писатель-фантаст, один из основателей киберпанка. Роман «Neuromancer» (1984) задал язык жанра." },
  { key: "austen", name: "Jane Austen", language: "en", biography: "Английская писательница (1775–1817), автор остроумных романов о нравах и браке, включая «Pride and Prejudice»." },
] as const;

type AuthorKey = (typeof authors)[number]["key"];

/**
 * language = language of the edition. priceByn = ILLUSTRATIVE demo range for Belarus (min, max), not real market data.
 * Covers: only books with a known ISBN get an Open Library cover URL; the rest use the generated typographic cover.
 */
const books: {
  title: string;
  author: AuthorKey;
  year: number;
  language: "ru" | "en";
  isbn?: string;
  genres: string[];
  priceByn: [number, number];
  description: string;
}[] = [
  { title: "1984", author: "orwell", year: 1949, language: "ru", genres: ["Антиутопия", "Фантастика", "Классика"], priceByn: [12, 22], description: "Уинстон Смит работает в Министерстве правды и переписывает прошлое по указке партии. Роман о тотальной слежке, языке как инструменте контроля и цене личной свободы." },
  { title: "Скотный двор", author: "orwell", year: 1945, language: "ru", genres: ["Сатира", "Антиутопия", "Классика"], priceByn: [8, 15], description: "Животные прогоняют хозяина и строят справедливую ферму, но вскоре власть переходит к самым хитрым. Короткая аллегория о том, как революции превращаются в новую тиранию." },
  { title: "О дивный новый мир", author: "huxley", year: 1932, language: "ru", genres: ["Антиутопия", "Фантастика", "Философская проза"], priceByn: [12, 22], description: "Общество будущего построено на биологической касте, лёгких удовольствиях и отказе от семьи. Дикарь из резервации сталкивается с миром, где счастье обязательно." },
  { title: "451 градус по Фаренгейту", author: "bradbury", year: 1953, language: "ru", genres: ["Антиутопия", "Фантастика"], priceByn: [12, 22], description: "Пожарный Монтэг сжигает книги, пока не начинает сомневаться в своей работе. Роман о цензуре, пустом развлечении и умении думать самостоятельно." },
  { title: "Дюна", author: "herbert", year: 1965, language: "ru", genres: ["Фантастика", "Приключения"], priceByn: [18, 35], description: "Пол Атрейдес попадает на пустынную планету Арракис, единственный источник пряности, от которой зависит вся империя. Политика, религия и экология переплетены в одну историю." },
  { title: "Основание", author: "asimov", year: 1951, language: "ru", genres: ["Фантастика"], priceByn: [15, 28], description: "Математик Гарри Селдон предсказывает падение Галактической империи и создаёт Основание, чтобы сократить тёмные века. Масштабная история о науке и истории." },
  { title: "Солярис", author: "lem", year: 1961, language: "ru", genres: ["Фантастика", "Философская проза"], priceByn: [12, 22], description: "Учёные изучают океан планеты Солярис, который, похоже, разумен, и сталкиваются с материализованными воспоминаниями. Роман о пределах познания и контакта." },
  { title: "Сто лет одиночества", author: "marquez", year: 1967, language: "ru", genres: ["Магический реализм", "Драма"], priceByn: [14, 26], description: "История семьи Буэндиа и вымышленного города Макондо, где чудеса соседствуют с обыденностью. Роман о времени, одиночестве и повторяющихся судьбах." },
  { title: "Хоббит", author: "tolkien", year: 1937, language: "ru", genres: ["Фэнтези", "Приключения"], priceByn: [16, 32], description: "Бильбо Бэггинс, домосед из Шира, неожиданно отправляется с отрядом гномов отвоёвывать сокровища у дракона. Сказочное путешествие о смелости и дружбе." },
  { title: "Рассказ служанки", author: "atwood", year: 1985, language: "ru", genres: ["Антиутопия", "Драма"], priceByn: [15, 28], description: "В тоталитарной Галааде женщины лишены прав, а героиня Фредова служит «служанкой» ради продолжения рода. История о контроле над телом и памятью." },
  { title: "Преступление и наказание", author: "dostoevsky", year: 1866, language: "ru", genres: ["Классика", "Психологический роман", "Драма"], priceByn: [9, 18], description: "Бедный студент Раскольников убивает ростовщицу ради «великой цели» и не может жить с этим. Психологический роман о вине, оправданиях и возможности искупления." },
  { title: "Братья Карамазовы", author: "dostoevsky", year: 1880, language: "ru", genres: ["Классика", "Психологический роман", "Философская проза"], priceByn: [14, 28], description: "Роман об убийстве помещика Фёдора Карамазова и о том, как это событие меняет жизнь трёх его сыновей. Книга о вере, свободе и ответственности." },
  { title: "Мастер и Маргарита", author: "bulgakov", year: 1967, language: "ru", genres: ["Классика", "Сатира", "Фэнтези"], priceByn: [12, 24], description: "Дьявол со свитой появляется в Москве 1930-х, а параллельно разворачивается история Понтия Пилата. Роман о трусости, любви и творчестве под давлением власти." },
  { title: "Война и мир", author: "tolstoy", year: 1869, language: "ru", genres: ["Классика", "Историческая проза"], priceByn: [20, 45], description: "Эпопея о судьбах нескольких дворянских семей на фоне войны с Наполеоном. Частные истории и большие исторические события соединены в одну картину эпохи." },
  { title: "Анна Каренина", author: "tolstoy", year: 1877, language: "ru", genres: ["Классика", "Драма", "Романтика"], priceByn: [12, 26], description: "Роман о любви замужней женщины и общественных условностях, которые ей не прощают этого чувства. Рядом разворачивается история помещика Левина и его поисков смысла." },
  { title: "Мёртвые души", author: "gogol", year: 1842, language: "ru", genres: ["Классика", "Сатира"], priceByn: [6, 14], description: "Чичиков ездит по помещикам и скупает «мёртвые души», то есть умерших крестьян, числящихся в документах живыми. Сатирическая галерея русских характеров." },
  { title: "Евгений Онегин", author: "pushkin", year: 1833, language: "ru", genres: ["Классика", "Поэзия", "Романтика"], priceByn: [5, 12], description: "Роман в стихах о столичном дворянине Онегине, Татьяне Лариной и их несостоявшемся счастье. Энциклопедия русской жизни начала XIX века." },
  { title: "Палата № 6", author: "chekhov", year: 1892, language: "ru", genres: ["Классика", "Психологический роман", "Драма"], priceByn: [4, 10], description: "Врач провинциальной больницы начинает разговаривать с пациентом палаты для душевнобольных и сам оказывается в опасной близости к ней. Повесть о границе между нормой и безумием." },
  { title: "Мы", author: "zamyatin", year: 1924, language: "ru", genres: ["Антиутопия", "Фантастика", "Классика"], priceByn: [8, 16], description: "В Едином Государстве у людей нет имён, только номера, а жизнь расписана по таблице. Инженер Д-503 ведёт дневник и постепенно понимает, чего его лишили." },
  { title: "Пикник на обочине", author: "strugatsky", year: 1972, language: "ru", genres: ["Фантастика", "Постапокалипсис"], priceByn: [9, 18], description: "После визита пришельцев на Земле остались Зоны, из которых сталкеры вывозят опасные и непонятные артефакты. История о цене надежды и о том, что мы не понимаем собственных открытий." },
  { title: "У войны не женское лицо", author: "alexievich", year: 1985, language: "ru", genres: ["Документальная проза", "Историческая проза"], priceByn: [14, 26], description: "Книга составлена из свидетельств женщин, воевавших в Великой Отечественной войне. Война рассказана через частные воспоминания, а не через сводки и победы." },
  { title: "Время секонд хэнд", author: "alexievich", year: 2013, language: "ru", genres: ["Документальная проза", "История"], priceByn: [18, 32], description: "Голоса людей о распаде СССР и о жизни после него. Документальная проза, в которой история складывается из рассказов обычных людей." },
  { title: "The Road", author: "mccarthy", year: 2006, language: "en", isbn: "9780307387899", genres: ["Постапокалипсис", "Драма"], priceByn: [25, 40], description: "Отец и сын идут на юг по выжженной земле после катастрофы. Минималистичная история о выживании и о том, что остаётся от человека, когда исчезает всё остальное." },
  { title: "Neuromancer", author: "gibson", year: 1984, language: "en", isbn: "9780441569595", genres: ["Фантастика", "Киберпанк"], priceByn: [28, 45], description: "Хакер Кейс получает последний шанс вернуться в киберпространство, если выполнит задание таинственного нанимателя. Основа жанра киберпанк." },
  { title: "Pride and Prejudice", author: "austen", year: 1813, language: "en", isbn: "9780141439518", genres: ["Классика", "Романтика"], priceByn: [18, 35], description: "Элизабет Беннет и мистер Дарси преодолевают взаимные предубеждения и социальные условности. Остроумный роман нравов о выборе, достоинстве и любви." },
];

const users = [
  { key: "admin", username: "admin", email: "admin@bookrate.local", role: "ADMIN" as const, password: ADMIN_PASSWORD, isBlocked: false },
  { key: "anna", username: "anna", email: "anna@example.com", role: "USER" as const, password: USER_PASSWORD, isBlocked: false },
  { key: "boris", username: "boris", email: "boris@example.com", role: "USER" as const, password: USER_PASSWORD, isBlocked: false },
  { key: "clara", username: "clara", email: "clara@example.com", role: "USER" as const, password: USER_PASSWORD, isBlocked: false },
  { key: "denis", username: "denis", email: "denis@example.com", role: "USER" as const, password: USER_PASSWORD, isBlocked: false },
  { key: "eve", username: "eve_blocked", email: "eve@example.com", role: "USER" as const, password: USER_PASSWORD, isBlocked: true },
];

type UserKey = (typeof users)[number]["key"];

const reviews: [UserKey, string, number, string?][] = [
  ["anna", "1984", 5, "Страшно узнаваемая книга. Особенно сильна идея про язык, который сужает мысль."],
  ["anna", "Дюна", 5, "Огромный мир, в котором политика и экология важнее битв. Перечитаю."],
  ["anna", "The Road", 4, "Тяжело, но очень честно. Короткие фразы бьют сильнее длинных описаний."],
  ["boris", "Преступление и наказание", 5, "Лучшее описание того, как человек сам себя загоняет в угол."],
  ["boris", "Мастер и Маргарита", 5, "Смеялся и грустил одновременно. Линия Пилата сильнее всего."],
  ["boris", "Братья Карамазовы", 4.5, "Тяжёлая, но очень цельная книга. Глава про Великого инквизитора остаётся в памяти."],
  ["boris", "Война и мир", 4],
  ["boris", "Мёртвые души", 4],
  ["boris", "Pride and Prejudice", 4],
  ["boris", "1984", 4.5, "Классика, которую стоит читать каждому."],
  ["boris", "Мы", 4, "Интересно увидеть, как многое из «1984» было задумано раньше."],
  ["boris", "О дивный новый мир", 3.5],
  ["clara", "Дюна", 4.5, "Пустыня, пряность и интриги Великих Домов. Затягивает с первых глав."],
  ["clara", "Хоббит", 5, "Уютное приключение, к которому приятно возвращаться."],
  ["clara", "Основание", 4.5, "Идея психоистории до сих пор впечатляет."],
  ["clara", "Солярис", 4, "Скорее философия, чем фантастика. Не для быстрого чтения."],
  ["clara", "Пикник на обочине", 4.5, "Короткая книга, после которой долго думаешь о Зоне."],
  ["clara", "Мастер и Маргарита", 4.5],
  ["clara", "Neuromancer", 3.5],
  ["clara", "1984", 4],
  ["denis", "Рассказ служанки", 4.5, "Тревожная книга. Особенно сильны недосказанность и тихий тон рассказчицы."],
  ["denis", "Сто лет одиночества", 5, "Читал как семейную сагу и как сказку одновременно."],
  ["denis", "У войны не женское лицо", 5, "Книга, которую читаешь медленно: за каждой историей живой человек."],
  ["denis", "Время секонд хэнд", 4.5],
  ["denis", "Анна Каренина", 4],
  ["denis", "Скотный двор", 4],
  ["denis", "The Road", 4.5],
  ["denis", "451 градус по Фаренгейту", 4, "Идея про книги и экраны остаётся актуальной."],
  ["denis", "О дивный новый мир", 4.5, "Местами пугает больше, чем «1984»."],
  ["denis", "Дюна", 3.5],
  ["eve", "1984", 2, "Не зашло."],
];

const extraShelf: [UserKey, string, LibraryStatus][] = [
  ["anna", "Neuromancer", "WANT_TO_READ"],
  ["anna", "Хоббит", "READ"],
  ["boris", "Дюна", "WANT_TO_READ"],
  ["clara", "The Road", "WANT_TO_READ"],
  ["denis", "Основание", "WANT_TO_READ"],
];

async function main() {
  // Demo data only: the seed wipes the tables and recreates everything.
  await prisma.review.deleteMany();
  await prisma.userBook.deleteMany();
  await prisma.bookGenre.deleteMany();
  await prisma.book.deleteMany();
  await prisma.genre.deleteMany();
  await prisma.author.deleteMany();
  await prisma.user.deleteMany();

  const userIds = new Map<UserKey, string>();
  for (const user of users) {
    const created = await prisma.user.create({
      data: {
        username: user.username,
        email: user.email,
        role: user.role,
        isBlocked: user.isBlocked,
        passwordHash: await bcrypt.hash(user.password, 10),
      },
    });
    userIds.set(user.key, created.id);
  }

  const authorIds = new Map<AuthorKey, string>();
  for (const author of authors) {
    const created = await prisma.author.create({ data: { name: author.name, biography: author.biography, language: author.language } });
    authorIds.set(author.key, created.id);
  }

  const genreIds = new Map<string, string>();
  for (const name of new Set(books.flatMap((book) => book.genres))) {
    genreIds.set(name, (await prisma.genre.create({ data: { name } })).id);
  }

  const bookIds = new Map<string, string>();
  for (const book of books) {
    const created = await prisma.book.create({
      data: {
        title: book.title,
        description: book.description,
        isbn: book.isbn ?? null,
        coverUrl: book.isbn ? `https://covers.openlibrary.org/b/isbn/${book.isbn}-L.jpg?default=false` : null,
        publishedAt: new Date(Date.UTC(book.year, 0, 1)),
        language: book.language,
        priceMinByn: book.priceByn[0],
        priceMaxByn: book.priceByn[1],
        authorId: authorIds.get(book.author)!,
        genres: { create: book.genres.map((name) => ({ genreId: genreIds.get(name)! })) },
      },
    });
    bookIds.set(book.title, created.id);
  }

  for (const [userKey, title, rating, text] of reviews) {
    const userId = userIds.get(userKey)!;
    const bookId = bookIds.get(title);
    if (!bookId) throw new Error(`Unknown book in seed reviews: ${title}`);
    await prisma.review.create({ data: { userId, bookId, rating, text: text ?? null } });
    await prisma.userBook.create({ data: { userId, bookId, status: "READ" } });
  }

  for (const [userKey, title, status] of extraShelf) {
    const bookId = bookIds.get(title);
    if (!bookId) throw new Error(`Unknown book in seed shelf: ${title}`);
    await prisma.userBook.create({ data: { userId: userIds.get(userKey)!, bookId, status } });
  }

  console.log(
    `Seeded ${users.length} users, ${authors.length} authors, ${genreIds.size} genres, ${books.length} books, ${reviews.length} reviews.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
