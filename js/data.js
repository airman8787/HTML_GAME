export const WIDTH = 520;
export const HEIGHT = 720;
export const TAU = Math.PI * 2;
export const MAX_POWER = 9;
export const ECLIPSE_DURATION = 1.65;
export const ECLIPSE_MAX = 100;
export const EXTEND_INTERVAL = 400000;
export const SEAL_DURATION = 22;

export const ASSET_PATHS = {
  // Maps
  river: 'assets/maps/river.webp',
  map2: 'assets/maps/map2.webp',
  map3: 'assets/maps/map3.webp',
  map4: 'assets/maps/map4.webp',
  map5: 'assets/maps/map5.webp',
  // Cut-ins
  cutboss: 'assets/cutins/cutboss.webp',
  cutmid: 'assets/cutins/cutmid.webp',
  // Sprites
  rabbit: 'assets/sprites/rabbit.webp',
  north: 'assets/sprites/north.webp',
  east: 'assets/sprites/east.webp',
  south: 'assets/sprites/south.webp',
  ember_north: 'assets/sprites/ember_north.webp',
  ember_east: 'assets/sprites/ember_east.webp',
  ember_south: 'assets/sprites/ember_south.webp',
  cat: 'assets/sprites/cat.webp',
  mio: 'assets/sprites/mio.webp',
  toka: 'assets/sprites/toka.webp',
  mid2: 'assets/sprites/mid2.webp',
  boss2: 'assets/sprites/boss2.webp',
  mid3: 'assets/sprites/mid3.webp',
  boss3: 'assets/sprites/boss3.webp',
  mid4: 'assets/sprites/mid4.webp',
  boss4: 'assets/sprites/boss4.webp',
  mid5: 'assets/sprites/mid5.webp',
  boss5: 'assets/sprites/boss5.webp',
  mob2: 'assets/sprites/mob2.webp',
  mob3: 'assets/sprites/mob3.webp',
  mob4: 'assets/sprites/mob4.webp',
  mob5: 'assets/sprites/mob5.webp',
  fox: 'assets/sprites/fox.webp',
  crane: 'assets/sprites/crane.webp',
  moth: 'assets/sprites/moth.webp',
  turtle: 'assets/sprites/turtle.webp',
  umbrella: 'assets/sprites/umbrella.webp',
  st1_lantern: 'assets/sprites/st1_lantern.webp',
  st1_koi: 'assets/sprites/st1_koi.webp',
  st2_jelly: 'assets/sprites/st2_jelly.webp',
  st2_prism: 'assets/sprites/st2_prism.webp',
  st3_tengu: 'assets/sprites/st3_tengu.webp',
  st3_biwa: 'assets/sprites/st3_biwa.webp',
  st4_owl: 'assets/sprites/st4_owl.webp',
  st4_bell: 'assets/sprites/st4_bell.webp',
  st5_astrolabe: 'assets/sprites/st5_astrolabe.webp',
  st5_seraph: 'assets/sprites/st5_seraph.webp',
  coin: 'assets/sprites/coin.webp',
  power: 'assets/sprites/power.webp'
};

// High-res refined portraits, hidden boss art, and hero cut-ins (loaded if present, graceful fallback otherwise)
export const OPTIONAL_ASSETS = {
  urone: 'assets/sprites/urone.webp',
  cut_urone: 'assets/cutins/cut_urone.webp',
  portrait_rabbit: 'assets/portraits/rabbit.webp',
  portrait_ember: 'assets/portraits/ember.webp',
  portrait_urone: 'assets/portraits/urone.webp',
  portrait_toka: 'assets/portraits/toka.webp',
  portrait_boss2: 'assets/portraits/boss2.webp',
  portrait_boss3: 'assets/portraits/boss3.webp',
  portrait_boss4: 'assets/portraits/boss4.webp',
  portrait_boss5: 'assets/portraits/boss5.webp'
};

export const ART_SCALE2 = new Set([
  'river', 'map2', 'map3', 'map4', 'map5',
  'cutboss', 'cutmid', 'mio', 'toka', 'rabbit',
  'boss2', 'boss3', 'boss4', 'boss5'
]);

export const LOADOUTS = {
  rabbit: {
    name: '月うさぎ',
    shortName: '月うさぎ',
    portrait: 'portrait_rabbit',
    fallbackPortrait: 'rabbit',
    eclipseName: '月蝕・満ち潮の残響',
    color: '#82f2c2',
    info: '【広角＆吸収安定型】満月(白)で広角拡散、新月(黒)で前方連奏へ切替。月蝕解放「満ち潮の残響」は全弾を音符に変え画面全体に衝撃波を放つ。'
  },
  ember: {
    name: '黒狐・朱音',
    shortName: '朱音',
    portrait: 'portrait_ember',
    fallbackPortrait: 'ember_south',
    eclipseName: '月蝕・陽炎の断弦',
    color: '#ff9662',
    info: '【貫通＆高火力型】満月(白)で広域狐火＋貫通波、新月(黒)で中央極太貫通へ切替。月蝕解放「陽炎の断弦」は全弾を音符に変え縦一列に極大ダメージ。'
  }
};

// Rebalanced 4-tier difficulty table (punchy ~60s stage pacing per act)
export const RANKS = [
  {
    name: '初級', en: 'Easy',
    density: 0.55, speed: 0.78,
    bossHpMul: 0.76, midHpMul: 0.74,
    startLife: 4, startEclipse: 100,
    spellBonusMul: 0.8,
    waveInterval: 3.4, before: 6, after: 7, extra: -2, spacing: 0.36, cooldown: 1.25
  },
  {
    name: '標準', en: 'Normal',
    density: 0.75, speed: 0.88,
    bossHpMul: 0.96, midHpMul: 0.92,
    startLife: 3, startEclipse: 100,
    spellBonusMul: 1.0,
    waveInterval: 3.1, before: 8, after: 9, extra: 0, spacing: 0.31, cooldown: 1.05
  },
  {
    name: '上級', en: 'Hard',
    density: 0.96, speed: 0.98,
    bossHpMul: 1.18, midHpMul: 1.14,
    startLife: 3, startEclipse: 100,
    spellBonusMul: 1.35,
    waveInterval: 2.8, before: 10, after: 12, extra: 2, spacing: 0.26, cooldown: 0.90
  },
  {
    name: '極夜', en: 'Lunatic',
    density: 1.18, speed: 1.06,
    bossHpMul: 1.40, midHpMul: 1.32,
    startLife: 3, startEclipse: 100,
    spellBonusMul: 1.8,
    waveInterval: 2.5, before: 12, after: 14, extra: 4, spacing: 0.22, cooldown: 0.78
  }
];

export const CHAPTERS = [
  {
    index: 0,
    act: '第一幕',
    title: '夜の参道',
    subtitle: '逆流する月灯りの川',
    map: 'river',
    mid: 'mio',
    boss: 'toka',
    bossPortrait: 'portrait_toka',
    names: ['潮笛の渡守・澪', '月蝕の灯守・燈花'],
    theme: { primary: '#ff8a5c', secondary: '#4de2d0', bgA: '#1d0d1c', bgB: '#091826', ring: '#ffbe82' },
    bossBaseHp: 2200,
    midBaseHp: 560,
    spells: [
      '音譜・潮の六重奏',
      '音譜・薄明の星時計',
      '音譜・宵宮・双つの灯籠',
      '音譜・満潮・星渡り',
      '音譜・終奏・逆巻く月輪'
    ],
    spellNotes: [
      '六拍子の潮風を笛に乗せて交差させる。澪は魚を驚かせないよう低音を控えめに吹いているとか。',
      '針の逆回転する時計盤。夜が延びたせいで、燈花の灯籠も明け方の時刻を見失っている。',
      'ふたつの送り灯籠が軌跡を編む。川上へ帰ろうとする灯火は、どれも持ち主の願いを宿す。',
      '一度静止した星屑が一斉に自機を狙い撃つ。止まる瞬間の「間」を読むのが切り返しの鍵。',
      '赤紫の月輪が逆巻き、大玉の満月が押し寄せる。参道の門番としての本気の一曲。'
    ]
  },
  {
    index: 1,
    act: '第二幕',
    title: '水晶の底流',
    subtitle: '万華鏡の反響する晶洞',
    map: 'map2',
    mid: 'mid2',
    boss: 'boss2',
    bossPortrait: 'portrait_boss2',
    names: ['晶窟の盾守・コハク', '水晶后・玻璃'],
    theme: { primary: '#56e6ff', secondary: '#b97aff', bgA: '#0b1a2e', bgB: '#160d29', ring: '#7cf0ff' },
    bossBaseHp: 2800,
    midBaseHp: 680,
    spells: [
      '音譜・水鏡のカノン',
      '音譜・反射する水脈',
      '音譜・双晶回廊',
      '音譜・硝子の奔流',
      '音譜・深層・万華鏡'
    ],
    spellNotes: [
      '左の旋律を半拍遅れて右が追う追複曲。コハクの盾は音を跳ね返すだけでなく蓄音もできる。',
      '晶洞の壁で跳ね返る蒼い水脈。画面端からの反射角を先読みすると、美しい安全地帯が見える。',
      '揺らぐ水晶の回廊。左右の結晶が導く道筋を信じて進むのが、玻璃の試練の礼儀作法。',
      '減速した水晶球が砕け散り、無数の針へ変じる。砕ける前に大きく距離を取るのが吉。',
      '六重対称の万華鏡。玻璃が最も愛する、昨日の音を閉じ込めた永遠のプリズム。'
    ]
  },
  {
    index: 2,
    act: '第三幕',
    title: '紅葉の渡廊',
    subtitle: '風上へ舞い戻る紅の橋',
    map: 'map3',
    mid: 'mid3',
    boss: 'boss3',
    bossPortrait: 'portrait_boss3',
    names: ['扇舞の楓音', '紅角の巫女・鹿乃'],
    theme: { primary: '#ff6942', secondary: '#ffd052', bgA: '#2a0f12', bgB: '#180c17', ring: '#ffae63' },
    bossBaseHp: 3400,
    midBaseHp: 780,
    spells: [
      '音譜・紅葉の舞曲',
      '音譜・落葉の輪舞',
      '音譜・紅橋の送り火',
      '音譜・錦秋の時雨',
      '音譜・千樹・逆さ紅葉'
    ],
    spellNotes: [
      '揺らぎ落ちる紅葉と赤い楔の協奏。楓音は橋を掃くのが面倒で扇で飛ばしているという噂。',
      '右へ左へと翻る落葉の輪舞曲。曲がり切る直前に逆方向へ抜けると驚くほど穏やか。',
      '燃える大玉が二重の火花へ弾ける送り火。鹿乃の角に下がる鈴が拍子を刻む。',
      '斜めに降り注ぐ秋の時雨と扇弾。小刻みなちょん避けが紅橋の拍子にぴったり合う。',
      '空へ噴き上がった紅葉が重力に引かれ降り注ぐ。逆さの時を象徴する錦秋の極致。'
    ]
  },
  {
    index: 3,
    act: '第四幕',
    title: '雪鐘の峠',
    subtitle: '朝を呼べぬ白夜の鐘楼',
    map: 'map4',
    mid: 'mid4',
    boss: 'boss4',
    bossPortrait: 'portrait_boss4',
    names: ['雪鈴の奏者・小夜', '冬鐘の女帝・六花'],
    theme: { primary: '#9cdbff', secondary: '#e8e4ff', bgA: '#101830', bgB: '#1a122e', ring: '#c9e8ff' },
    bossBaseHp: 3900,
    midBaseHp: 880,
    spells: [
      '音譜・雪鈴の余韻',
      '音譜・初雪の和音',
      '音譜・双鐘共鳴',
      '音譜・氷柱の五線譜',
      '音譜・残響・白夜の大鐘'
    ],
    spellNotes: [
      '一打ちのあとに三つの残響が追う雪鈴。小夜の手がかじかんでも、鈴の澄んだ音は濁らない。',
      '速度比 4:5:6 の長三和音を描く三重輪。耳で聴く和音が、そのまま目の前の隙間になる。',
      '左右の大鐘が交互に唸りを上げる共鳴弾幕。波が交差する瞬間の菱形を見極めたい。',
      '五線譜の上に凍り付いた氷柱が一斉に落下する。黄金の音符は六花が書き残した朝の譜面。',
      '吹雪と二重の大鐘が響き渡る白夜の交響。この音を超えた先に、月への道が拓かれる。'
    ]
  },
  {
    index: 4,
    act: '最終幕',
    title: '蝕月の浮宮',
    subtitle: '朝星を隠した女王の譜面台',
    map: 'map5',
    mid: 'mid5',
    boss: 'boss5',
    bossPortrait: 'portrait_boss5',
    names: ['星図の司書・宵', '蝕冠の女王・朔'],
    theme: { primary: '#c87cff', secondary: '#ffd86b', bgA: '#1d0d2e', bgB: '#0c0c24', ring: '#e8b6ff' },
    bossBaseHp: 4400,
    midBaseHp: 980,
    spells: [
      '音譜・黄道の夜想曲',
      '音譜・欠けゆく天蓋',
      '音譜・双星の軌道',
      '音譜・紫紺の流星群',
      '音譜・終蝕・夜明けの環'
    ],
    spellNotes: [
      '十二の星座を象る夜想曲。宵の眼鏡には、隠された明けの明星の座標だけが今も映っている。',
      '揺れながら狭まる紫の天蓋。夜を閉じ込めたい女王の祈りが、そのまま弾の檻になった。',
      '互いに惹かれ合う双子の星。金と紫の二連星は、離れられない姉妹の軌道の写し鏡。',
      '夜空を切り裂き砕ける流星群。弾け飛ぶ星屑の向こうに、わずかな薄明の色が覗く。',
      '金環と紫環が織りなす最後の蝕。ボムに頼らず真っ直ぐこの音を聴き届けた者だけが、裏譜へ至る。'
    ]
  }
];

export const CODA = {
  index: 5,
  act: '裏譜',
  title: '月の裏声',
  subtitle: '朝に消えるはずだった小さな独唱',
  map: 'map5',
  mid: 'mid5',
  boss: 'urone',
  bossPortrait: 'portrait_urone',
  names: ['', '月裏の歌姫・虚音'],
  theme: { primary: '#ff8cc6', secondary: '#8ceeff', bgA: '#260b24', bgB: '#0e1330', ring: '#ffb8df' },
  bossBaseHp: 5800,
  spells: [
    '',
    '裏譜・逆さの産声',
    '裏譜・双子の心拍',
    '裏譜・喰月の輪唱',
    '裏譜・明け渡す空'
  ],
  spellNotes: [
    '',
    '外周から中心へ吸い込まれる逆さの弾幕。生まれる前に夜へ紛れた、虚音の最初の一声。',
    '紅と桃の二拍がドクン、と脈打つ双子の心拍。姉の鼓動に寄り添い続けた永い夜の記憶。',
    '三つの声部が追いかけ合う輪唱の螺旋。もう姉の影に隠れず、自分の声で歌い切る決意。',
    '五重対称の花弁と星屑が夜空を解き放つ終曲。聴き届けたその先に、ふたりの夜明けが来る。'
  ]
};

export const PROLOGUES = {
  rabbit: [
    { side: 'narrator', speaker: '序章 ― 止まった夜明け', text: '本来なら東の空が白み始める刻限。けれど参道の川は上流へ逆流し、月はいまだ真上で黒く縁取られたまま動かない。' },
    { side: 'left', speaker: '月うさぎ', text: 'おや、川のお魚たちがびっくりしてるよ。それに――遠くの空から、ちいさな子守唄みたいな音が聞こえる！' },
    { side: 'left', speaker: '月うさぎ', text: '星猫たち、耳を澄ませて。誰かが夜を止めちゃったみたい。参道の向こうまで、音の正体を聴きに行こう！' }
  ],
  ember: [
    { side: 'narrator', speaker: '序章 ― 逆流の署名', text: '五つの境の拍子が狂い、夜明けが来ない。黒狐・朱音の音叉が、川の逆流に混じる不自然な共鳴音を拾い上げた。' },
    { side: 'left', speaker: '黒狐・朱音', text: '……ちっ、また厄介な異変だな。音叉が震えっぱなしで、まともに昼寝もできやしない。' },
    { side: 'left', speaker: '黒狐・朱音', text: '参道の川が逆巻き、空には蝕んだ月。誰が五つの境の拍を止めたのか――音の起点まで一気に踏み込んでやる。' }
  ]
};

// Expanded multi-turn exchanges: [arrivalLines[], farewellLines[]]
// index 0..9 = stage 1..5 mid & boss, 10 = hidden boss (Urone)
export const EXCHANGES = {
  rabbit: [
    // Stage 1 Mid: Mio
    [
      [
        { side: 'left', text: 'わぁ、川の音がぜんぶ逆さに流れてるよ！　澪さん、お魚たちは無事？' },
        { side: 'right', text: 'ああ、びっくりした稚魚はみんな舟のいけすに避難させたよ。あんた、こんな夜更けに川上へ行く気かい？' },
        { side: 'left', text: 'うん！　夜が止まっちゃった理由を確かめたいの。それに、遠くで誰かが歌ってるみたいで。' },
        { side: 'right', text: 'へえ、いい耳をしてるね。なら私の潮笛の拍子、しっかり聴き抜いて通ってごらん！' }
      ],
      [
        { side: 'left', text: 'あ、舟の陰から小さな尾びれが見えた！　もう元気よく泳げそうだね。' },
        { side: 'right', text: 'お見事だよ、月うさぎ。この先の灯籠を追いな――灯守の燈花なら、逆流の理由を何か聴いてるはずさ。' }
      ]
    ],
    // Stage 1 Boss: Toka
    [
      [
        { side: 'left', text: '燈花さん！　参道の灯籠たちが、ぜんぶ川上へ帰りたがってるよ。' },
        { side: 'right', text: 'ふふ、よく気づいたわね。夜が長すぎるせいで、火の芯まで寂しがっているのよ。' },
        { side: 'left', text: 'でもね、火の中から綺麗なメロディが聞こえるんだ。誰が灯籠に歌を吹き込んだの？' },
        { side: 'right', text: 'ひとつ捕まえて、耳を当ててごらんなさい。もっとも――私の灯火はそう簡単には掴めないわよ？' },
        { side: 'left', text: 'よぉし、星猫たちと一緒にお祭りみたいに遊んじゃおう！　いくよ、燈花さん！' }
      ],
      [
        { side: 'left', text: 'わぁ……灯籠の芯に耳を当てたら、水晶をこするみたいな澄んだ音がしたよ！' },
        { side: 'right', text: '本当にいい耳ね。その音は川底の晶洞から響いているの。底流への石段、私の灯りで照らしてあげるわ。' },
        { side: 'left', text: 'ありがとう、燈花さん！　水晶の奥まで行ってみるね！' }
      ]
    ],
    // Stage 2 Mid: Kohaku
    [
      [
        { side: 'left', text: 'わわっ、キラキラの洞窟！　あれ、大きな盾の裏で、だれか泣いてる音がするよ？' },
        { side: 'right', text: '泣いてなどおらん！　晶洞にこもった反響音だ。余所者がむやみに奥へ入るな！' },
        { side: 'left', text: 'もふもふの騎士さんだ！　その盾、音の鏡になってるんだね。ちょっとだけ通してくれる？' },
        { side: 'right', text: 'もふもふと呼ぶなっ！　近づくなら耳と尻尾を守れ、晶窟の盾守・コハクが相手だ！' }
      ],
      [
        { side: 'left', text: 'えへへ、ほんとだ！　私のくしゃみの音まで盾から返ってきちゃった。' },
        { side: 'right', text: 'ぐぬ……見事な身のこなしだ。奥におわす水晶后・玻璃さまなら、最初の一音の主をご存じのはずだ。' }
      ]
    ],
    // Stage 2 Boss: Hari
    [
      [
        { side: 'left', text: '玻璃さん、ここの水晶って昨日の音もしまっておけるんだよね？' },
        { side: 'right', text: 'ええ、私の晶洞は記憶の蓄音器。けれど今夜は、見知らぬ拍子が入り込んで共鳴が止まらないの。' },
        { side: 'left', text: 'その拍子、聴かせてくれる？　夜明けを連れて帰るヒントになりそうなの！' },
        { side: 'right', text: 'いいわ。ただし水晶に触れれば、眠っていた光が一斉に牙を剥く――耐えきれるかしら、小さな兎さん？' },
        { side: 'left', text: '大丈夫、星猫と一緒ならどんな万華鏡だってすり抜けられるよ！' }
      ],
      [
        { side: 'left', text: 'あ……水晶の奥から、紅葉をさくさく踏む足音が聞こえた！　秋の匂いまでしそう！' },
        { side: 'right', text: 'まあ、そこまで聴き分けたのね。次は紅葉の渡廊を訪ねなさい。あの足音には、切ない続きがあるわ。' },
        { side: 'left', text: 'わかった！　綺麗な水晶をありがとう、玻璃さん！' }
      ]
    ],
    // Stage 3 Mid: Kaede
    [
      [
        { side: 'left', text: 'あれれ？　楓音さんの扇、風のない方へ葉っぱを送ってるよ！' },
        { side: 'right', text: 'おっ、鋭いねえ！　今夜は風向きまで逆さだから、扇で拍子を取らないと橋が埋まっちゃうのさ。' },
        { side: 'left', text: 'すごい、葉っぱが宙で踊ってるみたい！　どこへ集めてるの？' },
        { side: 'right', text: 'さあて、当ててごらん？　私の紅葉の舞曲を抜けた先で、答え合わせをしようじゃないか！' }
      ],
      [
        { side: 'left', text: 'あ、橋の下だ！　葉っぱが五線譜みたいに綺麗に並んでるよ！' },
        { side: 'right', text: '大正解！　最後の一枚は紅角の巫女・鹿乃さまが預かってるよ。気をつけて行きな！' }
      ]
    ],
    // Stage 3 Boss: Kano
    [
      [
        { side: 'left', text: '鹿乃さん、その角の鈴すてきだね！　楓音さんから聞いた、最後の紅葉を貸してくれる？' },
        { side: 'right', text: 'おや、お月さまの使いかい？　だがこの一枚は、紅橋の拍子を繋ぎ止める大事な楔なのさ。' },
        { side: 'left', text: '夜が止まったままじゃ、みんな朝に会えないよ。どんな音が響いてるのか教えてほしいの！' },
        { side: 'right', text: 'よかろう。渡す前に、この橋の足拍子を一緒に踏んでおくれ。秋の錦、目に焼き付けるがいい！' },
        { side: 'left', text: 'うんっ！　リズムに合わせて、ひらひら避けてみせるよ！' }
      ],
      [
        { side: 'left', text: 'こつ、こつ、りん……。最後の一拍だけ、遠くの雪の鈴みたいな音が混ざってるね！' },
        { side: 'right', text: '見事な耳だ。北の雪鐘の峠から冷たい響きが降りてきている。凍えぬように、温かくして行きなさい。' },
        { side: 'left', text: 'うん、もふもふマントがあるから平気だよ！　行ってきます！' }
      ]
    ],
    // Stage 4 Mid: Sayo
    [
      [
        { side: 'left', text: '小夜ちゃん、手が真っ赤じゃない！　寒いのにずっと鈴を振ってるの？　私が持とうか？' },
        { side: 'right', text: 'だめ……私が離したら、この夜がもうひとつ長くなっちゃうの。お月さまから誰かが綱を引いてて……' },
        { side: 'left', text: 'そっか、小夜ちゃんが必死に夜を堪えてくれてたんだね。なら私がその音の絡まりをほどくよ！' },
        { side: 'right', text: '……ほんとうに？　じゃあ、私の雪鈴の余韻、ちゃんと受け止めて！' }
      ],
      [
        { side: 'left', text: 'ふぅ、響きが落ち着いたね！　今のうちに手を温めよ、ほら！' },
        { side: 'right', text: '……あったかい。ありがとう。六花さまの大鐘の下まで、雪に足跡をつけておいたからね。' }
      ]
    ],
    // Stage 4 Boss: Rikka
    [
      [
        { side: 'left', text: '六花さん！　朝を呼ぶはずの大鐘が、なんだか苦しそうにうなってるよ！' },
        { side: 'right', text: '……ええ。誰かが蝕んだ月から見えない綱を垂らし、この大鐘の舌を縛り付けているのです。' },
        { side: 'left', text: 'そんなのひどいよ！　私、その綱を緩める手伝いをするね！' },
        { side: 'right', text: '優しい子ですね。ならば凍てつく白夜の共鳴に耐え、私の鐘と共に空へ音を撃ち上げてください！' },
        { side: 'left', text: 'まかせて！　大鐘の音が雲を突き抜けるまで、全力で演奏しよう！' }
      ],
      [
        { side: 'left', text: 'わぁっ、綱の先を見て！　お月さまの縁に、紫の大きなお城が映ってるよ！' },
        { side: 'right', text: '蝕月の浮宮……女王・朔の居城です。あそこから夜を引き延ばしているのですね。どうか、彼女に朝を届けて。' },
        { side: 'left', text: 'うん、必ず話してくるよ！　六花さん、鐘を守っててね！' }
      ]
    ],
    // Stage 5 Mid: Yoi
    [
      [
        { side: 'left', text: 'わあ、星がいっぱいのお城！　……あれ？　星図の真ん中にぽっかり穴があいてるよ？' },
        { side: 'right', text: 'お止まりください。朔さまが「明けの明星」の頁をお隠しになったのです。ここから先は禁書庫ですよ。' },
        { side: 'left', text: '朝の星を隠しちゃったの！？　でもね、穴の向こうからかすかな光がまだ漏れてるよ！' },
        { side: 'right', text: '司書として見逃すわけには参りません。黄道の夜想曲――星の軌道を見切れますか？' }
      ],
      [
        { side: 'left', text: 'ほら、やっぱり朝の光はまだ消えてない！　間に合うね、宵さん！' },
        { side: 'right', text: '……眼鏡が曇ってしまいましたね。その光を辿ってください。女王は譜面台の前で、おひとりで待っています。' }
      ]
    ],
    // Stage 5 Boss: Saku
    [
      [
        { side: 'left', text: '朔さん！　地上では眠れない子たちが朝を待ってるの。どうして五つの境の拍を止めたの？' },
        { side: 'right', text: '……朝が来てはいけないのです。この蝕の夜にだけ、消えてしまった妹の声がまだ残っているのだから。' },
        { side: 'left', text: '妹さんの……声？　じゃあ、参道からずっと聞こえていた小さな子守唄は――' },
        { side: 'right', text: 'ええ。私が譜面台を止めている間だけ、あの子は歌っていられる。たとえ世界を夜に閉じ込めても、手放せないのです！' },
        { side: 'left', text: 'ひとりで抱えちゃだめだよ、朔さん！　私も一緒にその歌を覚えるから――まずは全力で聴かせて！' },
        { side: 'right', text: '……ならば見せてください、夜明けを呼ぶというあなたの光を！　終蝕の交響、受け止めなさい！' }
      ],
      [
        { side: 'left', text: 'ふぅ……すごかった。でもね、朔さんの弾幕の奥で、ずっと優しい声が寄り添ってたよ。' },
        { side: 'right', text: '……本当に、あなたにも聞こえていたのですね。……なら、最後の小節を。あの子はいつも、私の後ろで小声で歌うのです。' }
      ]
    ],
    // Hidden Boss: Urone
    [
      [
        { side: 'left', text: '――聞こえたよ、虚音ちゃん！　ずっとお姉さんの後ろで歌ってたんだね。' },
        { side: 'right', text: '……ふふ、見つかっちゃった。ボムにも頼らず、姉さんの音を真っ直ぐ聴き抜いてくれたんだね。' },
        { side: 'left', text: 'うん！　五つの境を回ってきたのは、あなたの歌にたどり着くためだった気がするよ。' },
        { side: 'right', text: 'わたしは月の裏側の声。朝が来たら消えちゃう歌よ。それでも――最後の独唱、最後まで聴いてくれる？' },
        { side: 'left', text: 'もちろん！　ひと音もこぼさず全部覚えるよ。だから思いっきり歌って、虚音ちゃん！' }
      ],
      [
        { side: 'left', text: '……聴いたよ、虚音ちゃん！　すっごく綺麗な歌だった。明日も私、この続きをみんなで歌えるよ！' },
        { side: 'right', text: 'ありがとう、月うさぎさん。誰かが覚えていてくれるなら、朝が来てもわたしの声は消えないね。' },
        { side: 'right', text: 'じゃあ、最初のひと音をあなたにあげる。……泣き虫の姉さんを起こすのに、使ってあげてね。' }
      ]
    ]
  ],

  ember: [
    // Stage 1 Mid: Mio
    [
      [
        { side: 'left', text: '川が逆流してやがるな。渡守、この起点を探してる――渡し賃は後払いでいいか？' },
        { side: 'right', text: 'おや、ずいぶん強気な黒狐だね。渡し賃より先に、あんたの腕前を見せてもらおうか。' },
        { side: 'left', text: '面倒な検問だな。俺の音叉は逆流の主を捉えてる、どいてくれ。' },
        { side: 'right', text: 'そう急くなよ。私の潮笛より速く川を渡れるなら、文句なしで通してやるさ！' }
      ],
      [
        { side: 'left', text: '舟を出すまでもなかったな。次の番人は誰だ？' },
        { side: 'right', text: 'まったく大した狐だよ。灯守の燈花さ――あの女の灯籠だけ、流れに逆らって燃えてるからね。' }
      ]
    ],
    // Stage 1 Boss: Toka
    [
      [
        { side: 'left', text: '妙な火だな。俺の狐火でも、あんな不自然な影は落ちない。' },
        { side: 'right', text: 'あら、黒狐・朱音じゃないの。見抜いたのね――今夜の灯籠は、別の響きを噛んでいるわ。' },
        { side: 'left', text: 'なら話は早い。火芯に混じった異物を置いていってもらおうか。' },
        { side: 'right', text: 'ふふ、強引なのは相変わらずね。腕に覚えがあるなら、私の灯火の中から直接抜き取ってごらんなさい！' },
        { side: 'left', text: '上等だ。音叉の共鳴で根こそぎ焼き払ってやる！' }
      ],
      [
        { side: 'left', text: '抜いたぞ。……ほお、水晶の欠片が火芯に噛んでやがったか。' },
        { side: 'right', text: 'お見事ね。その欠片が道標よ。川底の水晶洞へ持っていきなさい――送り主の匂いが濃くなるはずよ。' },
        { side: 'left', text: '借りを作ったな、燈花。礼は朝が戻ってからだ。' }
      ]
    ],
    // Stage 2 Mid: Kohaku
    [
      [
        { side: 'left', text: 'おい盾守、その大盾に残った傷――内側から割れてるな。何を閉じ込めた？' },
        { side: 'right', text: '鋭い目だな、黒狐！　晶洞で暴れ出した異変の反響を、この盾で必死に抑え込んでいるのだ！' },
        { side: 'left', text: '抑えるだけじゃキリがねえだろ。中を見せな、俺が音の芯を叩き割ってやる。' },
        { side: 'right', text: '盾を割られてたまるか！　傷ひとつ付けずに抜けられる腕があるなら見せてみろ！' }
      ],
      [
        { side: 'left', text: 'ほら、盾は無傷だ。修理代は請求するなよ。' },
        { side: 'right', text: 'はっ、見事な精密射撃だ！　通れ、音の出所は奥の玻璃さまの鏡に映っている。' }
      ]
    ],
    // Stage 2 Boss: Hari
    [
      [
        { side: 'left', text: '水晶后・玻璃だな。その鏡を借りる、この欠片の送り主の顔が見たい。' },
        { side: 'right', text: 'まあ、礼儀知らずな狐さん。けれど、その欠片を持ち帰ってくれたことには感謝するわ。' },
        { side: 'left', text: '礼はいい、さっさと映してくれ。夜が長引くと俺の昼寝時間が削られるんでな。' },
        { side: 'right', text: '焦らないで。私の鏡面は、あなたの炎すら倍にして跳ね返すわ――曇らせずに覗き込めるかしら？' },
        { side: 'left', text: '面白い。鏡ごと貫くつもりで撃ち込んでやるよ！' }
      ],
      [
        { side: 'left', text: '……顔までは映らんが、背景の朱い橋桁には見覚えがあるな。' },
        { side: 'right', text: '紅葉の渡廊よ。欠片は置いていって――証拠はもうその目に焼き付けたでしょう？' },
        { side: 'left', text: 'ああ、十分だ。次は秋の橋だな。' }
      ]
    ],
    // Stage 3 Mid: Kaede
    [
      [
        { side: 'left', text: '風上に散る紅葉か。おい、その扇の仕掛けを見せな。' },
        { side: 'right', text: 'やだなあ、手品師にタネを聞くなんて野暮だよ？　気になるなら見破ってみせな！' },
        { side: 'left', text: 'ほう、面白え。音叉は嘘をつかん――お前の扇、わざと拍子をずらしてるな？' },
        { side: 'right', text: 'ちっ、耳がいい狐は嫌いだよ！　紅葉の渦に巻かれて迷子になりな！' }
      ],
      [
        { side: 'left', text: '扇は囮だ。本当の拍子は橋の下から響いてやがるな。' },
        { side: 'right', text: 'うわ、完全にバレたか……。鹿乃さまには内緒にしてよね、通っていいから！' }
      ]
    ],
    // Stage 3 Boss: Kano
    [
      [
        { side: 'left', text: '紅角の巫女・鹿乃だな。この橋の拍子を無断で借りた奴がいる――通行帳を出してくれ。' },
        { side: 'right', text: 'はは、随分と真面目な探偵狐が来たもんだ。だが帳面より確かなものが、この橋板には染みついている。' },
        { side: 'left', text: '音か？　なら俺の専門分野だ。聴かせてもらおう。' },
        { side: 'right', text: 'よかろう、私の足拍子を追ってみな！　千樹の紅葉ごと、その耳で裁いてみせるがいい！' },
        { side: 'left', text: '望むところだ。一拍残らず見切ってやる！' }
      ],
      [
        { side: 'left', text: '――見つけたぞ。五拍に一度だけ、凍った金属音が混じる。北の峠の大鐘だな。' },
        { side: 'right', text: '耳も腕も一級品だ。雪鐘の峠は今夜ことさら冷える、足を取られるんじゃないよ。' },
        { side: 'left', text: '俺の狐火をなめるなよ。雪ごと溶かして登ってやる。' }
      ]
    ],
    // Stage 4 Mid: Sayo
    [
      [
        { side: 'left', text: 'おい小娘、その鈴の縄が擦り切れてるぞ。危ねえからこっちへ寄越しな。' },
        { side: 'right', text: 'だめっ、今手を離したら雪崩で鐘楼が埋まっちゃう！　先に揺れを止めないと……！' },
        { side: 'left', text: 'やれやれ、無茶しやがって。分かった、俺が共鳴波で揺れを相殺する――全力で鳴らせ！' },
        { side: 'right', text: 'う、うん！　負けないでね、黒狐さん！' }
      ],
      [
        { side: 'left', text: 'よし、揺れは止まった。縄は俺の予備の帯で結んどけ。' },
        { side: 'right', text: '助かった……！　ありがとう、六花さまの鐘楼まで雪戸を開けておくね！' }
      ]
    ],
    // Stage 4 Boss: Rikka
    [
      [
        { side: 'left', text: '鐘楼の揺れは押さえたぞ、冬鐘の女帝。で、空から綱を引いてる奴の名を聞こうか。' },
        { side: 'right', text: '……見事な手際です、黒狐。ですが相手は月の浮宮を統べる女王。半端な覚悟では凍りつきますよ。' },
        { side: 'left', text: '五つの境をめちゃくちゃにした張本人だ。直談判しねえわけにはいかんだろう。' },
        { side: 'right', text: 'ならばその綱を手繰る資格があるか――白夜の大鐘、その身に受けて証明なさい！' },
        { side: 'left', text: 'いい音だ、気合が入る。貫通弾で雲までぶち抜いてやるよ！' }
      ],
      [
        { side: 'left', text: '綱の端に月の紋と女王の署名か。随分と堂々たる犯行だな。' },
        { side: 'right', text: '蝕冠の女王・朔の居城は頭上です。綱を伝えば追いつける……どうか、彼女を救ってやってください。' },
        { side: 'left', text: '「救う」ねえ……まあ、言い分くらいは聞いてやるさ。' }
      ]
    ],
    // Stage 5 Mid: Yoi
    [
      [
        { side: 'left', text: '司書殿、禁書の貸し出しを願おうか。女王が出した命令書の控えがあるはずだ。' },
        { side: 'right', text: 'おや、随分と手回しの良い黒狐ですね。ですが当館の閲覧料は、命よりお高いですよ？' },
        { side: 'left', text: 'ツケにしとけ。夜明けが戻れば利息付きで返してやる。' },
        { side: 'right', text: 'お断りします。まずはこの星の列を抜けて、閲覧資格をお示しください！' }
      ],
      [
        { side: 'left', text: '命令書は目に写した。原本はちゃんと返すぞ、俺は律儀なもんだろ。' },
        { side: 'right', text: '……返却期限前に戻されたのは初めてです。女王の謁見室は右手ですよ。' }
      ]
    ],
    // Stage 5 Boss: Saku
    [
      [
        { side: 'left', text: '蝕冠の女王・朔だな。五つの現場ぜんぶでお前の署名を拾ってきた。言い分を聞こうか。' },
        { side: 'right', text: '……隠すつもりはありません。私が五つの境の拍を止め、明けの明星を封じました。' },
        { side: 'left', text: '動機はなんだ？　世界を闇に沈める悪趣味にしちゃ、音色がやけに切ねえじゃねえか。' },
        { side: 'right', text: '妹の……虚音の声が、この蝕の夜にだけ残るのです。朝に奪われるくらいなら、私は永遠に夜を奏でる！' },
        { side: 'left', text: '……なるほどな。なら譜面台から手を離せ、女王。その未練ごと俺の音叉で聴き届けてやる！' },
        { side: 'right', text: 'お黙りなさい！　あなたの狐火に、私の双月が消せるものなら消してみなさい！' }
      ],
      [
        { side: 'left', text: '……終わったな。おい朔、まだ譜面が震えてるぞ。お前だけの音じゃねえな？' },
        { side: 'right', text: '……狐火を、少し下げてやってください。とても小さな声なのです――驚かせないで。' }
      ]
    ],
    // Hidden Boss: Urone
    [
      [
        { side: 'left', text: 'さっきから息継ぎが二人分聞こえてやがる。出てきな、月の裏の歌い手。' },
        { side: 'right', text: '……ふふ、鋭い狐さん。ボムも使わず姉さんの曲を受け止めてくれたから、姿を現したの。' },
        { side: 'left', text: 'あんたが妹の虚音か。姉貴が世界を止めてまで守りたがった声、一曲聴かせてもらおうか。' },
        { side: 'right', text: '姉さんの声を借りずに歌うのは、これが初めて。朝が来る前に――わたしの独唱、特等席で聴いていって！' },
        { side: 'left', text: '特等席とは気が利くじゃねえか。一音も逃さず付き合ってやるよ！' }
      ],
      [
        { side: 'left', text: '……いい独唱だったぜ。夜を盗まなくたって、あんたの歌にはちゃんと客がつくさ。' },
        { side: 'right', text: 'ふふ、最初の客がぶっきらぼうな狐さんとはね。でも――すっごく嬉しかった。' },
        { side: 'right', text: 'ほら、公演の半券。朝になったら、姉さんに渡しておいてくれる？' }
      ]
    ]
  ]
};

export const ENDINGS = {
  normal: {
    rabbit: {
      title: '終幕　夜明けの参道',
      text: '止まっていた五つの境の拍子が、ひとつずつ息を吹き返した。参道の川は静かに海へ戻り、東の空が淡い薄紅に染まる。けれど月うさぎは知っている――朔の譜面台の奥に、まだ聴き届けていない小さな裏声が残っていることを。（ヒント：第5面ボス「朔」をボム不使用で倒すと……）'
    },
    ember: {
      title: '終幕　夜明けの参道',
      text: '音叉の共鳴が静まり、逆流していた川が元の流れを取り戻した。夜明けの光に目を細めながら、黒狐・朱音はふと空を見上げる。朔の背後にかすかに揺れていたもうひとつの息遣いが、まだ気にかかっていた。（ヒント：第5面ボス「朔」をボム不使用で倒すと……）'
    }
  },
  true: {
    rabbit: {
      title: '真終幕　ふたりの夜明け',
      text: '虚音が託した最初の一音を、月うさぎが朝の参道で口ずさむ。すると五つの境の鐘と灯籠と川音が和音になって重なり、浮宮の譜面台に柔らかな朝日が差し込んだ。姉妹の歌は、もう夜に隠さなくても空いっぱいに響き渡っている。'
    },
    ember: {
      title: '真終幕　ふたりの夜明け',
      text: '朝霧の参道で、黒狐・朱音は音叉を軽く叩いた。澄み渡る D–A–F–E の響きに合わせ、浮宮の窓辺からふたつの歌声が重なって降りてくる。「……悪くねえ目覚ましだな」。朱音は預かった半券を懐にしまい、ようやく気持ちのいい朝寝へと戻っていった。'
    }
  }
};
