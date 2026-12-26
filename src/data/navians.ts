import { NavianDef, TrainColorId } from '../types';

export const NAVIANS: NavianDef[] = [
  {
    id: 'leaf',
    name: 'リーフン',
    attribute: '草',
    attributeColor: '#2e9e62',
    sprite: 'assets/sprites/navian_leaf.png',
    homeRegionId: 'meadow',
    homeRegionName: 'はじまりの草原',
    roleTitle: '見習い車掌',
    bio: 'そよ風と旅が大好きな草のナビアン。いつも元気いっぱいに列車を案内してくれる頼もしい最初の相棒！',
    cheerLines: [
      '線路をつないで出発しよう！',
      '光っているパネルをタップして動かしてね！',
      '駅の順番をチェックしながら進めよう！',
    ],
  },
  {
    id: 'mori',
    name: 'モリン',
    attribute: '森',
    attributeColor: '#1f7a4c',
    sprite: 'assets/sprites/navian_mori.png',
    homeRegionId: 'forest',
    homeRegionName: 'ふしぎな森',
    roleTitle: '森の道案内人',
    bio: '深い森の抜け道にくわしいナビアン。葉っぱの笛で列車のみんなを励ましてくれるよ。',
    cheerLines: [
      '森のカーブを上手につなごう！',
      '障害物をよけてルートを作ろうね！',
    ],
  },
  {
    id: 'aqua',
    name: 'アクアン',
    attribute: '水',
    attributeColor: '#2d8bd4',
    sprite: 'assets/sprites/navian_aqua.png',
    homeRegionId: 'lake',
    homeRegionName: 'きらめく湖',
    roleTitle: '水上橋ナビゲーター',
    bio: 'きらめく湖の上を走る橋が大好きな水のナビアン。さわやかな笑顔で車内を明るくするよ！',
    cheerLines: [
      '湖の橋をわたって次の駅へ！',
      '①の駅から順番にまわろうね！',
    ],
  },
  {
    id: 'rock',
    name: 'ガンタン',
    attribute: '岩',
    attributeColor: '#b36b32',
    sprite: 'assets/sprites/navian_rock.png',
    homeRegionId: 'mountain',
    homeRegionName: 'そびえる山',
    roleTitle: '山岳保線マスター',
    bio: 'けわしい山の線路を守る力持ちのナビアン。分岐線路の仕組みにとってもくわしいんだ。',
    cheerLines: [
      '山の岩をよけてしっかり道を作ろう！',
      'T字の分岐線路も使いこなせるぞ！',
    ],
  },
  {
    id: 'flame',
    name: 'フレア',
    attribute: '火',
    attributeColor: '#e05834',
    sprite: 'assets/sprites/navian_flame.png',
    homeRegionId: 'desert',
    homeRegionName: '砂の王国',
    roleTitle: '蒸気機関エンジニア',
    bio: '自慢のゴーグルで機関車をピカピカに整備する火のナビアン。熱い砂漠の旅でもへっちゃら！',
    cheerLines: [
      'ボイラー絶好調！いつでも出発OKだ！',
      'オアシスの駅を順番にめぐろう！',
    ],
  },
  {
    id: 'snow',
    name: 'ユキノン',
    attribute: '氷',
    attributeColor: '#5c94c9',
    sprite: 'assets/sprites/navian_snow.png',
    homeRegionId: 'snow',
    homeRegionName: '雪の大地',
    roleTitle: '雪国トンネル駅長',
    bio: 'ふわふわのマフラーがトレードマーク。雪の大地にある不思議なワープトンネルの番人だよ。',
    cheerLines: [
      'ワープトンネルを使うと遠くへ一瞬で移動できるよ！',
      'あたたかくして旅をつづけようね！',
    ],
  },
  {
    id: 'star',
    name: 'キララン',
    attribute: '星',
    attributeColor: '#d99b1e',
    sprite: 'assets/sprites/navian_star.png',
    homeRegionId: 'kingdom',
    homeRegionName: 'ナビアン王国',
    roleTitle: '王国特級車掌',
    bio: 'ナビアン王国中央駅を守る憧れの特級車掌。すべての路線をつなぐ冒険者を待っているよ！',
    cheerLines: [
      'いよいよナビアン王国！最高のルートを描こう！',
      'みんなの力をあわせてゴールを目指そう！',
    ],
  },
  {
    id: 'hoshi',
    name: 'ホシノ',
    attribute: '光',
    attributeColor: '#8d5bd4',
    sprite: 'assets/sprites/navian_hoshi.png',
    homeRegionId: 'kingdom',
    homeRegionName: 'ナビアン王国・中央駅',
    roleTitle: '星空特急の旅人',
    bio: '全エリアを旅した運転士のもとへやってくる特別なナビアン。車窓から星をながめるのが大好き。',
    cheerLines: [
      'すてきな鉄道の旅をありがとう！',
      'これからもいっしょに世界中を走ろうね！',
    ],
  },
  {
    id: 'clock',
    name: 'クロックン',
    attribute: '時',
    attributeColor: '#8e54c9',
    sprite: 'assets/sprites/navian_clock.png',
    homeRegionId: 'clockwork',
    homeRegionName: 'からくり時計台',
    roleTitle: 'からくり時計技師',
    bio: '黄金の歯車と懐中時計が大好きな時のナビアン。回転ギアパネルのからくりを操り、ぴったりの時刻に列車を導くよ！',
    cheerLines: [
      '黄金のギアパネルをタップして回転させよう！',
      'カチッと歯車が合えば、きっと道がつながるよ！',
      '連動ギアは同じマークの歯車がいっしょに回るんだ！',
    ],
  },
  {
    id: 'magma',
    name: 'マグマン',
    attribute: '溶岩',
    attributeColor: '#e04826',
    sprite: 'assets/sprites/navian_magma.png',
    homeRegionId: 'volcano',
    homeRegionName: 'マグマ火山',
    roleTitle: '溶岩ブリッジ技師',
    bio: 'あつあつのマグマ火山を守る元気なナビアン。スイッチを踏むと飛び出す耐熱鉄橋のスペシャリストだよ！',
    cheerLines: [
      '🔥スイッチを通ると溶岩ブリッジ(🌋)が伸びるよ！',
      '熱いハートで線路をつなぎきろう！',
      'スイッチを先に踏むルートを組み立ててね！',
    ],
  },
  {
    id: 'aurora',
    name: 'オーロン',
    attribute: '星光',
    attributeColor: '#3ec6b8',
    sprite: 'assets/sprites/navian_aurora.png',
    homeRegionId: 'aurora',
    homeRegionName: 'オーロラ星空',
    roleTitle: '銀河信号ナビゲーター',
    bio: 'オーロラの光をまとう不思議なナビアン。カラー信号キーと星空ワープトンネルで銀河特急を導くよ！',
    cheerLines: [
      '同じ色の信号キー(🔑)を通るとゲート(🚦)が開くよ！',
      'オーロラのワープトンネルで星空をひとっ飛び！',
      'きらめく銀河の線路を完成させよう！',
    ],
  },
  {
    id: 'pearl',
    name: 'パールン',
    attribute: '深海',
    attributeColor: '#1e9bc4',
    sprite: 'assets/sprites/navian_pearl.png',
    homeRegionId: 'deepsea',
    homeRegionName: '深海トンネル',
    roleTitle: '深海エアロック技師',
    bio: 'きらめく真珠の光をまとう深海のナビアン。水圧バルブをひらき、一方通行の潮流レールで海底トンネルをすいすい案内するよ！',
    cheerLines: [
      '🫧真珠バルブを通ると水圧ゲート(🌊)が開くよ！',
      '▶潮流レールは矢印の向きに進むように繋ごう！',
      'サンゴ礁をよけて海底トンネルを駆け抜けよう！',
    ],
  },
  {
    id: 'celeste',
    name: 'ステラン',
    attribute: '天空',
    attributeColor: '#7c63f0',
    sprite: 'assets/sprites/navian_celeste.png',
    homeRegionId: 'skyway',
    homeRegionName: '星空の空中駅',
    roleTitle: '天空スカイウェイ車掌',
    bio: '雲の海を駆ける空中鉄道の案内人。星スイッチで光の橋をかけ、雲ワープと回転ギアで天空の駅を結ぶよ！',
    cheerLines: [
      '⭐星スイッチを通ると光のスターブリッジ(✨)がかかるよ！',
      '雲ワープと回転ギアを組み合わせて天空ルートを描こう！',
      'ドキドキモードで星風の気流を乗りこなそう！',
    ],
  },
  {
    id: 'milky',
    name: 'ミルキー',
    attribute: '菓子',
    attributeColor: '#e85d92',
    sprite: 'assets/sprites/navian_milky.png',
    homeRegionId: 'sweets',
    homeRegionName: 'お菓子の国',
    roleTitle: 'スイーツ特急車掌',
    bio: 'いちごクリームとキャンディの香りに包まれたお菓子の国のナビアン。甘い笑顔とロリポップ信号でみんなを元気にするよ！',
    cheerLines: [
      'あまいお菓子の国へようこそ！楽しく線路をつなごうね！',
      '信号ポイント(🚦)でひと休みしながら先を準備できるよ！',
      'ビスケットの回転ギアをカチッと回してみよう！',
    ],
  },
  {
    id: 'relic',
    name: 'レリクン',
    attribute: '遺跡',
    attributeColor: '#c48a28',
    sprite: 'assets/sprites/navian_relic.png',
    homeRegionId: 'ruins',
    homeRegionName: '古代遺跡',
    roleTitle: '古代遺跡の探検家',
    bio: '黄金の砂石とヒスイの輝きを宿す古代遺跡のナビアン。いにしえのスイッチやワープ回廊のヒミツにとてもくわしいよ！',
    cheerLines: [
      '古代スイッチを踏んで、眠っていた橋を呼び起こそう！',
      'ワープ回廊と一方通行レールを見極めて進もう！',
      '黄金神殿のナゾをいっしょに解き明かそう！',
    ],
  },
  {
    id: 'prism',
    name: 'プリズン',
    attribute: '虹',
    attributeColor: '#3b9ad9',
    sprite: 'assets/sprites/navian_prism.png',
    homeRegionId: 'rainbow',
    homeRegionName: '虹の架け橋',
    roleTitle: 'レインボー特級車掌',
    bio: '七色の光をまとう虹の架け橋の案内人。すべてのギミックが集まるグランド路線で、最高の鉄道の旅を演出してくれるよ！',
    cheerLines: [
      '七色のレールをつないで、虹の架け橋を駆け抜けよう！',
      'ギミックを順番に解けば、7×7の大盤面もバッチリだよ！',
      'ぼくといっしょにグランド・レインボー特急を走らせよう！',
    ],
  },
  {
    id: 'lucky',
    name: 'ラッキン',
    attribute: '幸運',
    attributeColor: '#e5a93c',
    sprite: 'assets/sprites/navian_lucky.png',
    homeRegionId: 'special_gold',
    homeRegionName: '幸運のゴールド駅',
    roleTitle: '黄金のラッキー車掌',
    bio: 'スペシャル駅にだけ現れるレアな幸運のナビアン！黄金の四つ葉コインで、運転士にすてきなごほうびルーレットを届けてくれるよ！',
    cheerLines: [
      'スペシャル駅へようこそ！キラキラの🎁イベント駅を通ろう！',
      '幸運のルーレットで豪華なごほうびをねらおうね！',
      'きみの旅にたくさんのラッキーが訪れますように！',
    ],
  },
  {
    id: 'matsuri',
    name: 'マツリン',
    attribute: '祝祭',
    attributeColor: '#e04c5a',
    sprite: 'assets/sprites/navian_matsuri.png',
    homeRegionId: 'special_festival',
    homeRegionName: 'お祭りランタン駅',
    roleTitle: 'お祭りランタン案内人',
    bio: '提灯のあかりと太鼓のリズムが大好きな祝祭のレアナビアン！スペシャル駅を盛り上げて、お宝いっぱいの祝祭イベントを開いてくれるよ！',
    cheerLines: [
      'わっしょい！お祭りランタン駅へようこそ！',
      '🎁イベント駅を通ると、すてきなお祭りイベントが始まるよ！',
      '提灯の光をたどって楽しくゴールをめざそう！',
    ],
  },
];

export function getNavianById(id: string): NavianDef {
  return NAVIANS.find((n) => n.id === id) ?? NAVIANS[0];
}

export interface TrainLevelInfo {
  level: 1 | 2 | 3;
  name: string;
  seats: number;
  cars: number;
  upgradeCost: number;
  sprite: string;
  desc: string;
}

export const TRAIN_LEVELS: Record<1 | 2 | 3, TrainLevelInfo> = {
  1: {
    level: 1,
    name: 'はじまりの列車',
    seats: 2,
    cars: 1,
    upgradeCost: 0,
    sprite: 'assets/sprites/train_lvl1.png',
    desc: 'あたたかい木製キャブの小さな蒸気機関車。ナビアンを2体まで乗せられるよ！',
  },
  2: {
    level: 2,
    name: '冒険列車',
    seats: 4,
    cars: 2,
    upgradeCost: 120,
    sprite: 'assets/sprites/train_lvl2.png',
    desc: '客車が2両にパワーアップ！ナビアンを4体まで乗せて賑やかに旅できるよ！',
  },
  3: {
    level: 3,
    name: 'ナビアン特急',
    seats: 6,
    cars: 3,
    upgradeCost: 260,
    sprite: 'assets/sprites/train_lvl3.png',
    desc: '近未来の流線形ボディと星のエンブレム！客車3両・最大6体のナビアンと走る最高峰の特急！',
  },
};

export interface TrainColorTheme {
  id: TrainColorId;
  name: string;
  cost: number;
  swatch: string;
  hueRotate: number;
  accent: string;
  missionOnly?: boolean;
  scheduleOnly?: boolean;
  unlockHint?: string;
}

export const TRAIN_COLORS: TrainColorTheme[] = [
  { id: 'classic_red', name: 'クラシック', cost: 0, swatch: '#d94c3d', hueRotate: 0, accent: '#ffe08a' },
  { id: 'emerald_voyage', name: 'エメラルド', cost: 60, swatch: '#2e9e62', hueRotate: 110, accent: '#a8f5c7' },
  { id: 'royal_blue', name: 'ロイヤルブルー', cost: 90, swatch: '#3574d4', hueRotate: 210, accent: '#b7dcff' },
  { id: 'sunshine_gold', name: 'サンシャイン', cost: 110, swatch: '#e8a825', hueRotate: 38, accent: '#fff0a6' },
  { id: 'sakura_pink', name: 'サクラエクスプレス', cost: 130, swatch: '#e678a8', hueRotate: 315, accent: '#ffd6e9' },
  {
    id: 'sunset_amber',
    name: '夕焼けエクスプレス',
    cost: 0,
    swatch: '#f27929',
    hueRotate: 18,
    accent: '#ffd89e',
    missionOnly: true,
    unlockHint: 'ミッション「ぴったりエコ運転！」',
  },
  {
    id: 'starlight_violet',
    name: '星くずオーロラ',
    cost: 0,
    swatch: '#8b5cf6',
    hueRotate: 265,
    accent: '#e0d4ff',
    missionOnly: true,
    unlockHint: 'ミッション「オーロラ星空の旅！」',
  },
  {
    id: 'strawberry_macaron',
    name: 'ストロベリーマカロン',
    cost: 0,
    swatch: '#ff7eb6',
    hueRotate: 332,
    accent: '#ffe3f1',
    missionOnly: true,
    unlockHint: 'ミッション「お菓子の国へスイーツ旅！」',
  },
  {
    id: 'ancient_gold',
    name: '古代ゴールド',
    cost: 0,
    swatch: '#d4a024',
    hueRotate: 46,
    accent: '#fff3b8',
    missionOnly: true,
    unlockHint: 'ミッション「古代遺跡のナゾを追え！」',
  },
  {
    id: 'rainbow_prism',
    name: 'レインボープリズム',
    cost: 0,
    swatch: 'linear-gradient(135deg, #ff6b8b, #ffd84d, #4cd182, #52b6f7, #a970ff)',
    hueRotate: 175,
    accent: '#ffffff',
    missionOnly: true,
    unlockHint: 'ミッション「虹の架け橋を駆け抜けろ！」',
  },
  {
    id: 'midnight_galaxy',
    name: 'ミッドナイト銀河',
    cost: 0,
    swatch: '#3a4ba8',
    hueRotate: 235,
    accent: '#b8ccff',
    missionOnly: true,
    unlockHint: 'ミッション「ドキドキ2連勝チャレンジ！」',
  },
  {
    id: 'mint_cream',
    name: 'ミントクリーム',
    cost: 0,
    swatch: '#38c9a7',
    hueRotate: 155,
    accent: '#d6fff4',
    missionOnly: true,
    unlockHint: 'ミッション「豪華駅舎を建てよう！」',
  },
  {
    id: 'golden_festival',
    name: '黄金フェスティバル',
    cost: 0,
    swatch: 'linear-gradient(135deg, #ffe26a, #f59e0b, #e04c5a)',
    hueRotate: 42,
    accent: '#fff5b8',
    missionOnly: true,
    unlockHint: 'スペシャル駅イベントで解放！',
  },
  {
    id: 'lucky_starlight',
    name: 'ラッキースター',
    cost: 0,
    swatch: 'linear-gradient(135deg, #ffd84d, #4cd182, #52b6f7)',
    hueRotate: 88,
    accent: '#e8fff2',
    missionOnly: true,
    unlockHint: 'スペシャル駅イベントで解放！',
  },
  {
    id: 'starlight_night',
    name: '夜行ブルートレイン',
    cost: 0,
    swatch: 'linear-gradient(135deg, #1a2468, #4b5fd6, #ffe37a)',
    hueRotate: 228,
    accent: '#dce6ff',
    missionOnly: true,
    scheduleOnly: true,
    unlockHint: '特別ダイヤ「星降る夜行特急」クリアで解放！',
  },
  {
    id: 'sunrise_caramel',
    name: '朝焼けキャラメル特急',
    cost: 0,
    swatch: 'linear-gradient(135deg, #ff7e5f, #feb47b, #fff0b8)',
    hueRotate: 26,
    accent: '#ffe8d1',
    missionOnly: true,
    scheduleOnly: true,
    unlockHint: '特別ダイヤ「朝焼けのスイーツ急行」クリアで解放！',
  },
  {
    id: 'winter_illumination',
    name: 'イルミネーションホワイト',
    cost: 0,
    swatch: 'linear-gradient(135deg, #74c0fc, #e7f5ff, #ffd43b)',
    hueRotate: 192,
    accent: '#e8f7ff',
    missionOnly: true,
    scheduleOnly: true,
    unlockHint: '特別ダイヤ「冬のイルミネーション特別便」クリアで解放！',
  },
  {
    id: 'blossom_gold',
    name: '桜ゴールド特別色',
    cost: 0,
    swatch: 'linear-gradient(135deg, #ff85b3, #ffd6e8, #ffe066)',
    hueRotate: 324,
    accent: '#ffeef6',
    missionOnly: true,
    scheduleOnly: true,
    unlockHint: '特別ダイヤ「春風の桜吹雪ライナー」クリアで解放！',
  },
];

export function getTrainColor(id: TrainColorId): TrainColorTheme {
  return TRAIN_COLORS.find((c) => c.id === id) ?? TRAIN_COLORS[0];
}

export function getStationSprite(level: 1 | 2 | 3): string {
  if (level >= 3) return 'assets/sprites/station_grand.png';
  if (level === 2) return 'assets/sprites/station_luxury.png';
  return 'assets/sprites/station_basic.png';
}
