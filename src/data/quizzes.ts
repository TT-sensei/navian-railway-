import { Grade, QuizQuestion, Subject } from '../types';

export const SUBJECT_LABELS: Record<Subject, string> = {
  kokugo: '国語',
  sansu: '算数',
  rika: '理科',
  shakai: '社会',
  eigo: '英語',
};

export const GRADES: Grade[] = [1, 2, 3, 4, 5, 6];
export const SUBJECTS: Subject[] = ['kokugo', 'sansu', 'rika', 'shakai', 'eigo'];

const CURATED_QUESTIONS: QuizQuestion[] = [
  // ============== 国語 (KOKUGO) ==============
  {
    id: 'ko_1_1', grade: 1, subject: 'kokugo',
    prompt: '「山」の よみかたは どれかな？',
    choices: ['やま', 'かわ', 'もり', 'そら'], answerIndex: 0,
    hint: 'たかい ところの なまえだよ。',
    explanation: '「山」は「やま」と よみます。',
  },
  {
    id: 'ko_1_2', grade: 1, subject: 'kokugo',
    prompt: '「おおきい」の はんたいの ことばは？',
    choices: ['ちいさい', 'ながい', 'はやい', 'あつい'], answerIndex: 0,
    hint: 'おおきい ⇔ 〇〇さい',
    explanation: '「おおきい」の はんたいは「ちいさい」です。',
  },
  {
    id: 'ko_2_1', grade: 2, subject: 'kokugo',
    prompt: '「春」の つぎに くる きせつは どれ？',
    choices: ['夏（なつ）', '秋（あき）', '冬（ふゆ）', '朝（あさ）'], answerIndex: 0,
    hint: 'あつくて うみに いきたくなる きせつだよ。',
    explanation: 'きせつは「春 → 夏 → 秋 → 冬」の じゅんばんです。',
  },
  {
    id: 'ko_2_2', grade: 2, subject: 'kokugo',
    prompt: '「電車」の 正しい よみかたは？',
    choices: ['でんしゃ', 'くるま', 'きしゃ', 'ばす'], answerIndex: 0,
    hint: '電気で はしる 乗りものだよ。',
    explanation: '「電車」は「でんしゃ」と よみます。',
  },
  {
    id: 'ko_3_1', grade: 3, subject: 'kokugo',
    prompt: '「駅」の へん（左がわ）は 何という 漢字かな？',
    choices: ['馬（うま）', '車（くるま）', '金（かね）', '木（き）'], answerIndex: 0,
    hint: 'むかし 乗りものとして かつやくした 動物だよ。',
    explanation: '「駅」は「馬へん」の漢字です。昔、馬を乗りつぐ場所だったことに由来します。',
  },
  {
    id: 'ko_3_2', grade: 3, subject: 'kokugo',
    prompt: '「出発」の 反対の意味の 言葉は どれ？',
    choices: ['到着（とうちゃく）', '進行（しんこう）', '停車（ていしゃ）', '運転（うんてん）'], answerIndex: 0,
    hint: '目的地に つくことを 何というかな？',
    explanation: '「出発」の反対は「到着」です。',
  },
  {
    id: 'ko_4_1', grade: 4, subject: 'kokugo',
    prompt: 'ことわざ「石の上にも〇〇年」の 〇〇に入る 数字は？',
    choices: ['三', '五', '十', '百'], answerIndex: 0,
    hint: 'つらいことでも がまんして 続けると 成功するという意味だよ。',
    explanation: '「石の上にも三年」といいます。',
  },
  {
    id: 'ko_4_2', grade: 4, subject: 'kokugo',
    prompt: '「あたたかい」の 漢字で、気温に つかうのは どれ？',
    choices: ['暖かい', '温かい', '熱い', '暑い'], answerIndex: 0,
    hint: '「日」がついている 漢字を えらぼう！',
    explanation: '気温や天気には「暖かい」、飲み物や人の心には「温かい」を使います。',
  },
  {
    id: 'ko_5_1', grade: 5, subject: 'kokugo',
    prompt: '四字熟語「一石〇〇鳥」の 〇〇に入る 漢字は？',
    choices: ['二', '三', '四', '五'], answerIndex: 0,
    hint: 'ひとつの行動で ふたつの利益を得ることだよ。',
    explanation: '「一石二鳥（いっせきにちょう）」といいます。',
  },
  {
    id: 'ko_5_2', grade: 5, subject: 'kokugo',
    prompt: '「先生の お話を 〇〇」の 敬語として 正しいのは？',
    choices: ['うかがう', 'おっしゃる', '召し上がる', 'ご覧になる'], answerIndex: 0,
    hint: '自分が「聞く」ことを へりくだって 言う言葉だよ。',
    explanation: '「聞く」の謙譲語は「うかがう」です。',
  },
  {
    id: 'ko_6_1', grade: 6, subject: 'kokugo',
    prompt: '「急がば〇〇」のことわざの 続きは どれ？',
    choices: ['回れ', '走れ', '止まれ', '飛べ'], answerIndex: 0,
    hint: '急いでいるときほど、安全で確実な道を選ぶのが早いという意味だよ。',
    explanation: '「急がば回れ」といいます。',
  },
  {
    id: 'ko_6_2', grade: 6, subject: 'kokugo',
    prompt: '「誠実」の 正しい読みかたは どれ？',
    choices: ['せいじつ', 'まこじつ', 'しょうじつ', 'しんじつ'], answerIndex: 0,
    hint: 'まごころがあって ウソのない様子をあらわすよ。',
    explanation: '「誠実」は「せいじつ」と読みます。',
  },

  // ============== 理科 (RIKA) ==============
  {
    id: 'ri_1_1', grade: 1, subject: 'rika',
    prompt: 'あさがおの たねを まくと、さいしょに でてくるのは？',
    choices: ['め（ふたば）', 'おおきな はな', 'たね', 'み'], answerIndex: 0,
    hint: 'ちいさな みどり色の はっぱが 2まい でてくるよ。',
    explanation: 'たねに 水をあげると、まず「め（ふたば）」が出てきます。',
  },
  {
    id: 'ri_1_2', grade: 1, subject: 'rika',
    prompt: 'たいようは あさ、どの方角から のぼるかな？',
    choices: ['ひがし', 'にし', 'きた', 'みなみ'], answerIndex: 0,
    hint: 'あさは 「ひがし」、ゆうがたは 「にし」だよ。',
    explanation: '太陽は朝「東（ひがし）」からのぼり、夕方「西（にし）」にしずみます。',
  },
  {
    id: 'ri_2_1', grade: 2, subject: 'rika',
    prompt: 'こんちゅう（虫）の あしは 全部で 何本あるかな？',
    choices: ['6本', '4本', '8本', '2本'], answerIndex: 0,
    hint: 'カブトムシや チョウの あしを かぞえてみよう！',
    explanation: 'こんちゅうの あしは むねから 6本 はえています。',
  },
  {
    id: 'ri_2_2', grade: 2, subject: 'rika',
    prompt: '水を とても つめたく 冷やすと 何になる？',
    choices: ['こおり（氷）', 'すいじょうき', 'すな', 'けむり'], answerIndex: 0,
    hint: '冷凍庫に 水をいれると かたくなるよね。',
    explanation: '水は0℃以下になると、かたまって氷になります。',
  },
  {
    id: 'ri_3_1', grade: 3, subject: 'rika',
    prompt: 'じしゃくの N極と S極を 近づけると どうなる？',
    choices: ['引き合う', 'しりぞけ合う', 'なにもおきない', 'とける'], answerIndex: 0,
    hint: 'ちがう極どうしは 仲良しだよ！',
    explanation: 'N極とS極など、ちがう極どうしは引き合います。同じ極どうしはしりぞけ合います。',
  },
  {
    id: 'ri_3_2', grade: 3, subject: 'rika',
    prompt: '豆電球が つくのは、電気を通す どの材料かな？',
    choices: ['鉄（てつ）', 'プラスチック', '木', 'ガラス'], answerIndex: 0,
    hint: '金属（きんぞく）は 電気を通すよ！',
    explanation: '鉄や銅、アルミニウムなどの金属は電気を通します。',
  },
  {
    id: 'ri_4_1', grade: 4, subject: 'rika',
    prompt: '水が ふっとうして あわが出る 温度は 約何度？',
    choices: ['100℃', '50℃', '0℃', '200℃'], answerIndex: 0,
    hint: 'やかんのお湯が ぐつぐつ わく温度だよ。',
    explanation: '水は約100℃でふっとうし、水蒸気に変わります。',
  },
  {
    id: 'ri_4_2', grade: 4, subject: 'rika',
    prompt: '夏の夜空に みえる「夏の大三角」の 星の1つは？',
    choices: ['ベガ', 'シリウス', 'ポラリス', '火星'], answerIndex: 0,
    hint: 'こと座の おりひめ星だよ！',
    explanation: '夏の大三角は、ベガ・アルタイル・デネブの3つの一等星です。',
  },
  {
    id: 'ri_5_1', grade: 5, subject: 'rika',
    prompt: '植物の種子が 発芽するために 必要な3つの条件は「水・適当な温度」と もう1つは？',
    choices: ['空気', '日光', '肥料', '土'], answerIndex: 0,
    hint: '種子が 呼吸するために 必要なものだよ。',
    explanation: '発芽の3条件は「水・空気・適当な温度」です。日光や肥料は成長に必要です。',
  },
  {
    id: 'ri_5_2', grade: 5, subject: 'rika',
    prompt: 'ふりこが 1往復する時間を 変えるのは どれ？',
    choices: ['ふりこの長さ', 'おもりの重さ', 'ふれはば', '糸の色'], answerIndex: 0,
    hint: '糸を 長くすると ゆっくり ゆれるよ。',
    explanation: 'ふりこの1往復の時間は、ふりこの長さだけで決まります。',
  },
  {
    id: 'ri_6_1', grade: 6, subject: 'rika',
    prompt: 'ものが 燃えるときに 必要で、空気の約21%をしめる気体は？',
    choices: ['酸素', '窒素', '二酸化炭素', '水素'], answerIndex: 0,
    hint: 'わたしたちが 呼吸で 吸っている 気体だよ。',
    explanation: '酸素にはものを燃やすはたらきがあります。',
  },
  {
    id: 'ri_6_2', grade: 6, subject: 'rika',
    prompt: 'てこで、力を加える点の ことを 何という？',
    choices: ['力点', '支点', '作用点', '頂点'], answerIndex: 0,
    hint: '「力」を加える「点」だよ！',
    explanation: 'てこは「支点・力点・作用点」の3つの点ではたらきます。',
  },

  // ============== 社会 (SHAKAI) ==============
  {
    id: 'sh_1_1', grade: 1, subject: 'shakai',
    prompt: 'しんごうきが 「あか」の ときは どうする？',
    choices: ['とまる', 'はしる', 'わたる', 'とぶ'], answerIndex: 0,
    hint: 'あんぜんに まもる ルールだよ！',
    explanation: '赤信号のときは かならず 止まります。',
  },
  {
    id: 'sh_1_2', grade: 1, subject: 'shakai',
    prompt: 'てがみを だすときに いれる あかい はこは？',
    choices: ['ゆうびんポスト', 'ごみばこ', 'れいぞうこ', 'たからばこ'], answerIndex: 0,
    hint: 'まちの かどに たっているよ。',
    explanation: '手紙は 郵便ポストに 入れると とどけてくれます。',
  },
  {
    id: 'sh_2_1', grade: 2, subject: 'shakai',
    prompt: '火事が おきたときに かけつけてくれる 車は？',
    choices: ['消防車（しょうぼうしゃ）', 'ごみ収集車', 'バス', 'トラック'], answerIndex: 0,
    hint: 'まっかな 車で サイレンを ならすよ。',
    explanation: '火事を消すために 消防車が かけつけます。',
  },
  {
    id: 'sh_2_2', grade: 2, subject: 'shakai',
    prompt: 'きっぷを 買って 電車に のる 場所は どこ？',
    choices: ['駅（えき）', '図書館', '病院', '公園'], answerIndex: 0,
    hint: 'ホームや かいさつが あるよ！',
    explanation: '電車に乗る場所は「駅」です。',
  },
  {
    id: 'sh_3_1', grade: 3, subject: 'shakai',
    prompt: '地図記号で「〒」の マークが 表す 場所は？',
    choices: ['郵便局', '小学校', '警察署', '市役所'], answerIndex: 0,
    hint: '手紙や はがきを あつかう 場所だよ。',
    explanation: '「〒」は郵便局をあらわす地図記号です。',
  },
  {
    id: 'sh_3_2', grade: 3, subject: 'shakai',
    prompt: '地図の 上の方向は、ふつう どの方角？',
    choices: ['北', '南', '東', '西'], answerIndex: 0,
    hint: '方位じしんの「N」が 上を向いているよ。',
    explanation: 'ふつうの地図では、上が北、下が南、右が東、左が西です。',
  },
  {
    id: 'sh_4_1', grade: 4, subject: 'shakai',
    prompt: '日本の 都道府県は 全部で いくつ ある？',
    choices: ['47', '45', '50', '36'], answerIndex: 0,
    hint: '1都・1道・2府・43県 を 全部 たしてみよう！',
    explanation: '日本には 47の 都道府県があります。',
  },
  {
    id: 'sh_4_2', grade: 4, subject: 'shakai',
    prompt: '日本で いちばん 面積が大きい 都道府県は？',
    choices: ['北海道', '岩手県', '東京都', '長野県'], answerIndex: 0,
    hint: '日本の いちばん 北に あるよ！',
    explanation: '北海道は日本で最も面積が広い都道府県です。',
  },
  {
    id: 'sh_5_1', grade: 5, subject: 'shakai',
    prompt: '日本で いちばん 長い川は どれ？',
    choices: ['信濃川', '利根川', '石狩川', '四万十川'], answerIndex: 0,
    hint: '長野県から 新潟県へ 流れる 長さ367kmの 川だよ。',
    explanation: '日本一長い川は信濃川（しなのがわ）です。',
  },
  {
    id: 'sh_5_2', grade: 5, subject: 'shakai',
    prompt: '自動車や電車を たくさん 作る 産業を 何という？',
    choices: ['工業', '農業', '水産業', '林業'], answerIndex: 0,
    hint: '工場で ものを 作る 産業だよ。',
    explanation: '工場で製品を作る産業を「工業」といいます。',
  },
  {
    id: 'sh_6_1', grade: 6, subject: 'shakai',
    prompt: '日本で はじめて 鉄道が開通したのは、新橋と どこ の間？',
    choices: ['横浜', '大阪', '京都', '名古屋'], answerIndex: 0,
    hint: '1872年（明治5年）に 開通した 港町だよ！',
    explanation: '1872年に新橋〜横浜間で日本初の鉄道が開通しました。',
  },
  {
    id: 'sh_6_2', grade: 6, subject: 'shakai',
    prompt: '日本国憲法の 三大原則は「国民主権」「基本的人権の尊重」と もう1つは？',
    choices: ['平和主義', '三権分立', '地方自治', '義務教育'], answerIndex: 0,
    hint: '戦争をせず 平和を大切にする 原則だよ。',
    explanation: '三大原則は「国民主権・基本的人権の尊重・平和主義」です。',
  },

  // ============== 英語 (EIGO) ==============
  {
    id: 'en_1_1', grade: 1, subject: 'eigo',
    prompt: 'えいごで 「ありがとう」は どれかな？',
    choices: ['Thank you', 'Hello', 'Good night', 'Sorry'], answerIndex: 0,
    hint: '「サンキュー！」って いうよね！',
    explanation: '「ありがとう」は英語で Thank you です。',
  },
  {
    id: 'en_1_2', grade: 1, subject: 'eigo',
    prompt: 'えいごで 「あか（赤）」は どれ？',
    choices: ['Red', 'Blue', 'Green', 'Yellow'], answerIndex: 0,
    hint: 'りんごの いろだよ！',
    explanation: '赤は Red、青は Blue、緑は Green、黄色は Yellow です。',
  },
  {
    id: 'en_2_1', grade: 2, subject: 'eigo',
    prompt: '英語で 「電車・列車」は どれかな？',
    choices: ['Train', 'Bus', 'Car', 'Ship'], answerIndex: 0,
    hint: 'トレイン と よむよ！',
    explanation: '列車・電車は英語で Train です。',
  },
  {
    id: 'en_2_2', grade: 2, subject: 'eigo',
    prompt: '英語で 数字の 「7」は どれ？',
    choices: ['Seven', 'Six', 'Eight', 'Five'], answerIndex: 0,
    hint: 'ワン、ツー、スリー…と かぞえてみよう！',
    explanation: '7は英語で Seven です。',
  },
  {
    id: 'en_3_1', grade: 3, subject: 'eigo',
    prompt: '英語で 「駅（えき）」は どれ？',
    choices: ['Station', 'School', 'Park', 'Library'], answerIndex: 0,
    hint: 'ステーション と 発音するよ！',
    explanation: '駅は英語で Station です。',
  },
  {
    id: 'en_3_2', grade: 3, subject: 'eigo',
    prompt: '「I like apples.」の 意味は どれ？',
    choices: ['わたしはりんごが好きです', 'わたしはバナナが好きです', 'これはりんごです', 'りんごをください'], answerIndex: 0,
    hint: 'like は「好き」、apples は「りんご」だよ。',
    explanation: 'I like apples. は「わたしはりんごが好きです」という意味です。',
  },
  {
    id: 'en_4_1', grade: 4, subject: 'eigo',
    prompt: '英語で 「水曜日」は どれ？',
    choices: ['Wednesday', 'Monday', 'Friday', 'Sunday'], answerIndex: 0,
    hint: 'ウェンズデー と 読むよ。',
    explanation: '水曜日は Wednesday です。',
  },
  {
    id: 'en_4_2', grade: 4, subject: 'eigo',
    prompt: '「What time is it?」と 聞かれたら、何を 答える？',
    choices: ['いまの時刻', '好きな食べ物', '天気', '名前'], answerIndex: 0,
    hint: 'time は「時間」のことだよ！',
    explanation: 'What time is it? は「いま何時ですか？」という意味です。',
  },
  {
    id: 'en_5_1', grade: 5, subject: 'eigo',
    prompt: '「Turn right.」は どちらに 曲がる 案内かな？',
    choices: ['右に曲がる', '左に曲がる', 'まっすぐ進む', '止まる'], answerIndex: 0,
    hint: 'right は「右」、left は「左」だよ！',
    explanation: 'Turn right. は「右に曲がってください」です。',
  },
  {
    id: 'en_5_2', grade: 5, subject: 'eigo',
    prompt: '「I want to go to Hokkaido.」の 意味は？',
    choices: ['北海道に行きたいです', '北海道に住んでいます', '北海道に行きました', '北海道が広いです'], answerIndex: 0,
    hint: 'want to は「〜したい」という意味だよ。',
    explanation: 'want to go to 〜 で「〜へ行きたい」という意味になります。',
  },
  {
    id: 'en_6_1', grade: 6, subject: 'eigo',
    prompt: '「I went to the station yesterday.」の 時制は？',
    choices: ['過去（きのう行った）', '未来（あした行く）', '現在（いま行く）', '命令（行きなさい）'], answerIndex: 0,
    hint: 'went は go の 過去形、yesterday は「きのう」だよ。',
    explanation: 'went は go の過去形なので「きのう駅へ行きました」という意味です。',
  },
  {
    id: 'en_6_2', grade: 6, subject: 'eigo',
    prompt: '英語で 「冒険（ぼうけん）」を あらわす 単語は？',
    choices: ['Adventure', 'Mountain', 'Ticket', 'Bridge'], answerIndex: 0,
    hint: 'アドベンチャー と 読むよ！',
    explanation: 'Adventure は「冒険」という意味です。',
  },
];

function shuffleChoices(correct: string, distractors: string[]): { choices: string[]; answerIndex: number } {
  const unique = Array.from(new Set([correct, ...distractors])).slice(0, 4);
  while (unique.length < 4) {
    unique.push(String(Number(correct) + unique.length + 1));
  }
  const arr = [...unique];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return { choices: arr, answerIndex: arr.indexOf(correct) };
}

function generateMathQuestion(grade: Grade): QuizQuestion {
  const r = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
  const id = `math_${grade}_${Date.now()}_${r(10, 99)}`;

  if (grade === 1) {
    const a = r(2, 9);
    const b = r(1, 9);
    const ans = a + b;
    const { choices, answerIndex } = shuffleChoices(String(ans), [
      String(ans + 1),
      String(Math.max(1, ans - 1)),
      String(ans + 2),
    ]);
    return {
      id,
      grade,
      subject: 'sansu',
      prompt: `つぎの けいさんを しよう！\n${a} ＋ ${b} ＝ ？`,
      choices,
      answerIndex,
      hint: `${a} から ${b} だけ かぞえすすめてみよう！`,
      explanation: `${a} ＋ ${b} ＝ ${ans} だよ！`,
    };
  }

  if (grade === 2) {
    const a = r(2, 9);
    const b = r(2, 9);
    const ans = a * b;
    const { choices, answerIndex } = shuffleChoices(String(ans), [
      String(ans + a),
      String(Math.max(2, ans - b)),
      String(ans + 2),
    ]);
    return {
      id,
      grade,
      subject: 'sansu',
      prompt: `九九（くく）に チャレンジ！\n${a} × ${b} ＝ ？`,
      choices,
      answerIndex,
      hint: `${a} の だんを となえてみよう！`,
      explanation: `${a} × ${b} ＝ ${ans} です！`,
    };
  }

  if (grade === 3) {
    const b = r(2, 9);
    const ans = r(2, 9);
    const a = b * ans;
    const { choices, answerIndex } = shuffleChoices(String(ans), [
      String(ans + 1),
      String(Math.max(1, ans - 1)),
      String(ans + 2),
    ]);
    return {
      id,
      grade,
      subject: 'sansu',
      prompt: `わり算に チャレンジ！\n${a} ÷ ${b} ＝ ？`,
      choices,
      answerIndex,
      hint: `${b} に 何をかけると ${a} に なるかな？`,
      explanation: `${b} × ${ans} ＝ ${a} なので、答えは ${ans} です！`,
    };
  }

  if (grade === 4) {
    const w = r(4, 12);
    const h = r(3, 9);
    const ans = w * h;
    const { choices, answerIndex } = shuffleChoices(`${ans} ㎠`, [
      `${(w + h) * 2} ㎠`,
      `${ans + w} ㎠`,
      `${Math.max(6, ans - h)} ㎠`,
    ]);
    return {
      id,
      grade,
      subject: 'sansu',
      prompt: `たて ${h}cm、よこ ${w}cm の 長方形の 面積は？`,
      choices,
      answerIndex,
      hint: '長方形の面積 ＝ たて × よこ で 計算できるよ！',
      explanation: `${h} × ${w} ＝ ${ans} ㎠ です！`,
    };
  }

  if (grade === 5) {
    const a = r(2, 6);
    const b = r(3, 8);
    const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
    const lcm = (a * b) / gcd(a, b);
    const { choices, answerIndex } = shuffleChoices(String(lcm), [
      String(lcm * 2),
      String(a + b),
      String(lcm + a),
    ]);
    return {
      id,
      grade,
      subject: 'sansu',
      prompt: `${a} と ${b} の 最小公倍数は いくつ？`,
      choices,
      answerIndex,
      hint: `${a} の倍数と ${b} の倍数を ならべて 最初に そろう数を 探そう！`,
      explanation: `${a} と ${b} の最小公倍数は ${lcm} です！`,
    };
  }

  // Grade 6: Speed / Distance / Time (fitting a railway game!)
  const speed = r(4, 9) * 10; // 40..90 km/h
  const hours = r(2, 5);
  const dist = speed * hours;
  const { choices, answerIndex } = shuffleChoices(`${dist} km`, [
    `${dist + speed} km`,
    `${Math.max(20, dist - speed)} km`,
    `${speed + hours} km`,
  ]);
  return {
    id,
    grade,
    subject: 'sansu',
    prompt: `時速 ${speed}km で走る列車が、${hours}時間 走ると 何km 進む？`,
    choices,
    answerIndex,
    hint: '道のり ＝ 速さ × 時間 で 計算しよう！',
    explanation: `${speed} × ${hours} ＝ ${dist} km 進みます！`,
  };
}

export function pickQuizQuestion(
  grade: Grade,
  subject: Subject,
  missedIds: string[] = [],
  preferMissed = false
): QuizQuestion {
  if (preferMissed && missedIds.length > 0) {
    const missedMatch = CURATED_QUESTIONS.find((q) => missedIds.includes(q.id));
    if (missedMatch) return missedMatch;
  }

  if (subject === 'sansu') {
    return generateMathQuestion(grade);
  }

  const exactPool = CURATED_QUESTIONS.filter((q) => q.grade === grade && q.subject === subject);
  if (exactPool.length > 0) {
    return exactPool[Math.floor(Math.random() * exactPool.length)];
  }
  const subjectPool = CURATED_QUESTIONS.filter((q) => q.subject === subject);
  return subjectPool[Math.floor(Math.random() * subjectPool.length)] ?? generateMathQuestion(grade);
}
