import * as THREE from 'three';

export const b2t = (bx, by, bz) => new THREE.Vector3(bx, bz, -by);
export const t2b = (v) => ({ x: v.x, y: -v.z, z: v.y });

// =========================================================================
// 1. DUAL-KV (PRISMATIC + VORTEX ONLY), V11-B WING STYLES & THEME PRESETS
// =========================================================================
export const KV_KEYS = ['prismatic', 'vortex'];
export const KV_TAGS = ['L1', 'L2', 'L3', 'L4', 'R1', 'R2', 'R3', 'R4'];
export const KV_CONFIG = {
  prismatic: { name: '破浪炽峰', defaultTheme: 'prismatic_aurora', c1: '#143ca9', c2: '#ff7818' },
  vortex: { name: '潮流现场', defaultTheme: 'vortex_solar_cyan', c1: '#ffe01a', c2: '#12d668' },
};

export const WING_STYLES = ['burst', 'solid_blue', 'solid_arena'];
export const WING_STYLE_LABELS = { burst: '主K延展', solid_blue: '深蓝字翼', solid_arena: '潮流字翼' };
export const SEATING_MODES = ['1v3', '1v1', 'keynote'];
export const SEATING_LABELS = { '1v3': '1v3 圆桌', '1v1': '1v1 对谈', 'keynote': '主旨清台' };

export const THEME_PRESETS = {
  prismatic_aurora: {
    label: '钴蓝炽峰',
    washL: '#ff9644', washR: '#3c8eff', wall: '#4e94ff', sideGraze: '#64a2ff',
    haloC: '#2b88ff', haloSide: '#ff8a28', beam1: '#2b82ff', beam2: '#ff943a',
    stepLed: '#ff9c42', sideHalo: '#3c90ff', silkTint: '#2b4b86', hemiSky: '#86c0ff', hemiGnd: '#343848',
    bg: '#071228', fog: '#0a1a38',
  },
  vortex_solar_cyan: {
    label: '潮流黄绿',
    washL: '#4a9eff', washR: '#36e092', wall: '#4a94f8', sideGraze: '#5aa8ff',
    haloC: '#24e282', haloSide: '#3c92ff', beam1: '#2e88ff', beam2: '#38e694',
    stepLed: '#ffe24a', sideHalo: '#24df80', silkTint: '#244e82', hemiSky: '#8cc8ff', hemiGnd: '#2b3a4c',
    bg: '#071632', fog: '#0a1e44',
  },
  summit_neutral: {
    label: '峰会冷白',
    washL: '#ffe8c8', washR: '#b8d8f8', wall: '#f2e2ca', sideGraze: '#dbe8f8',
    haloC: '#d6ecff', haloSide: '#ecc88a', beam1: '#b8deff', beam2: '#f2cf92',
    stepLed: '#ebe3d1', sideHalo: '#c7bfad', silkTint: '#444e5c', hemiSky: '#b8cee8', hemiGnd: '#444650',
    bg: '#09111e', fog: '#0c1628',
  },
};

// =========================================================================
// 2. 11-MODULE DIRECT-EXPANDED PRESENTER DOCK & CURATED CAMERA SLIDES (52°)
//    Splits 互动区一 into 互动区一 A & 互动区一 B in BOTH camera & walker modes!
// =========================================================================
export const AREAS = [
  { id: 'exterior',  num: '①', name: '外场酒店',  slideIds: [0, 1, 21] },
  { id: 'lobby',     num: '②', name: '大堂签到',  slideIds: [2, 3] },
  { id: 'iz1a',      num: '③', name: '互动区一A', slideIds: [4], iz1Scheme: 'a' },
  { id: 'iz1b',      num: '④', name: '互动区一B', slideIds: [5], iz1Scheme: 'b' },
  { id: 'beni',      num: '⑤', name: 'Beni体验',  slideIds: [6, 18] },
  { id: 'totems',    num: '⑥', name: '11座立牌',  slideIds: [7, 8] },
  { id: 'magcover',  num: '⑦', name: '封面打卡',  slideIds: [9, 19] },
  { id: 'ballroom',  num: '⑧', name: '主会场八翼', slideIds: [10, 11, 12] },
  { id: 'ribbons',   num: '⑨', name: '侧墙跑马灯', slideIds: [13] },
  { id: 'cocktail',  num: '⑩', name: 'B1酒会',    slideIds: [14, 15, 16, 20] },
  { id: 'overview',  num: '⑪', name: '全馆地图',  slideIds: [17] },
];

export const SLIDES = [
  // 0..1: ① 外场酒店
  {
    areaIdx: 0, code: '01A', short: '酒店与江岸', viewLabel: '酒店与江岸',
    badge: '01 · 外场酒店 · 外滩城市区位',
    title: '上海外滩茂悦大酒店 · 黄浦路 199 号城市外观',
    desc: '从西北侧看酒店双塔与落客门廊，江对岸是陆家嘴天际线。点击酒店标识可进入 1F 大堂。',
    tip: '点击酒店标识进入大堂，或按 → 查看落客门廊。',
    pos: b2t(-116, 38, 45), tgt: b2t(-20, -26, 32), fov: 52,
    zone: 'exterior', roofCut: false, pinMode: 'arrival', wallLessAllowed: false,
    ctx: { kv: false, views: true, iz1Scheme: false, wing: false, seating: false, lights: false, wallLess: false, overview: false },
  },
  {
    areaIdx: 0, code: '01B', short: '落客门廊', viewLabel: '落客门廊',
    badge: '01 · 外场酒店 · 正门落客门廊',
    title: '黄浦路 199 号正门迎宾落客区 & 通透玻璃门厅',
    desc: '1.62m 嘉宾抵店视角：行政轿车驶入 HYATT ON THE BUND 落客雨棚，透过通透门厅玻璃直望大堂迎宾主视觉。',
    tip: '💡 点击右下角蓝色小玩偶，可直接从酒店正门走进 1F 大堂逛全场！',
    pos: b2t(-49.1, -49, 1.74), tgt: b2t(-24.7, -33.7, 3.4), fov: 52,
    zone: 'exterior', roofCut: false, pinMode: 'geo', wallLessAllowed: false,
    ctx: { kv: false, views: true, iz1Scheme: false, wing: false, seating: false, lights: false, wallLess: false, overview: false },
  },
  // 2..3: ② 大堂签到
  {
    areaIdx: 1, code: '02A', short: '大堂全景', viewLabel: '大堂全景',
    badge: '02 · 大堂签到 · 入场全景透视',
    title: '1F 挑空大堂 · 24m 横屏 & 纯净 4.0×3.0m 签到墙+桌',
    desc: '从大堂入口看向二层横屏。左侧是 4.00×3.00m 签到主屏与 3.50m 大理石签到台。',
    tip: '💡 点击顶部「破浪炽峰 / 潮流现场」即时换装；点下方「无墙纯舞美」可单独审视签到装置。',
    pos: b2t(-17.99, -24.20, 1.85), tgt: b2t(-4.65, -28.65, 3.41), fov: 52,
    zone: 'lobby', roofCut: false, pinMode: 'none', wallLessAllowed: true,
    ctx: { kv: false, views: true, iz1Scheme: false, wing: false, seating: false, lights: true, wallLess: true, overview: false },
  },
  {
    areaIdx: 1, code: '02B', short: '签到正面特写', viewLabel: '签到特写',
    badge: '02 · 大堂签到 · 正面特写',
    title: '纯净 4.00×3.00m 签到主屏 & 3.50m 签到台正面细节',
    desc: '去掉多余暖金长虹玻璃翼墙与立体字后的极简高级感：正对 4:3 签到主屏与胡桃木格栅大理石签到桌，视觉聚焦主 KV 画面。',
    tip: '💡 点下方「看尺寸」可直接叠加 4.00×3.00m 主屏与 3.50m 签到台的大号工程尺寸标牌。',
    pos: b2t(-12.48, -26.88, 1.62), tgt: b2t(-4.656, -26.81, 1.66), fov: 52,
    zone: 'lobby', roofCut: false, pinMode: 'none', wallLessAllowed: true,
    ctx: { kv: false, views: true, iz1Scheme: false, wing: false, seating: false, lights: true, wallLess: true, overview: false },
  },
  // 4: ③ 互动区一 A (Scheme A: Minimalist 4.00x2.25m LED)
  {
    areaIdx: 2, code: '03A', short: '互动区一A', viewLabel: '极简LED屏',
    forceIZ1Scheme: 'a',
    badge: '03 · 互动区一 A · 极简落地 LED 大屏',
    title: '互动区一 [方案A] · 靠近 F1 门的 4.00×2.25m 极简落地高清屏',
    desc: '4.00×2.25m 落地屏设在 F1 门前。屏后至已开门扇最近约 1.80m，布展时请复核转弯净宽。',
    tip: '💡 点底部「互动区一B」即可秒切对比热词打卡墙方案，点顶部即可随时换两套主视觉！',
    pos: b2t(10.18, -24.55, 1.58), tgt: b2t(11.65, -19.35, 1.5), fov: 52,
    zone: 'foyer', roofCut: false, pinMode: 'none', wallLessAllowed: true,
    ctx: { kv: false, views: false, iz1Scheme: false, wing: false, seating: false, lights: true, wallLess: true, overview: false },
  },
  // 5: ④ 互动区一 B (Scheme B: Booth + 2026 Buzzword Sticker Wall)
  {
    areaIdx: 3, code: '03B', short: '互动区一B', viewLabel: '热词打卡墙',
    forceIZ1Scheme: 'b',
    badge: '04 · 互动区一 B · 2026 年度热词磁贴打卡墙',
    title: '互动区一 [方案B] · 精简展位 + 2026 年度热词贴纸打卡墙',
    desc: '4.90×1.85×3.00m 展位位于 2、3 号柱之间，向内收约 69cm，右侧为观众可自由粘贴的 2026 年度热词墙。',
    tip: '💡 点底部「互动区一A」即可对比极简 LED 大屏方案；点右下角蓝色玩偶可走近细看热词卡片！',
    pos: b2t(10.11, -25.25, 1.62), tgt: b2t(11.56, -19.67, 1.46), fov: 52,
    zone: 'foyer', roofCut: false, pinMode: 'none', wallLessAllowed: true,
    ctx: { kv: false, views: false, iz1Scheme: false, wing: false, seating: false, lights: true, wallLess: true, overview: false },
  },
  // 6: ⑤ Beni体验区 (4.90x2.50m straight outer lane + middle 6-ball divider + gentle 16.5cm arch ramp + mini goal)
  {
    areaIdx: 4, code: '04A', short: 'Beni体验', viewLabel: '闭环全景',
    badge: '05 · 互动区二 · Beni 全地形体育闭环体验区',
    title: 'Beni 体育闭环体验区（外侧直线 → 中间球排隔离 → 尾端掉头 / 北侧单峰坡 → 推球入网）',
    desc: '4.90×2.50m 深炭黑 EPDM 赛道采用清晰直觉的逆时针闭环：中间 6 颗体育球（网球 / 足球 / 篮球）一字排开形成中轴隔离带；Beni 从左下 START 沿外侧直线赛道一路冲刺到底 → 绕过最右侧篮球 180° 调头 → 丝滑驶过北侧 16.5cm（13°）舒缓拱坡 → 下坡一脚推足球入网触发 GOAL 灯光庆祝。',
    tip: '💡 观察单台动态 Beni 完整跑完「外侧直线 → 绕尾球调头 → 缓坡上下 → 推球入网」15 秒闭环；点「动态跟拍」可低机位全程追拍！',
    pos: b2t(19.72, -24.45, 1.98), tgt: b2t(19.36, -19.39, 0.48), fov: 52,
    zone: 'foyer', roofCut: false, pinMode: 'none', wallLessAllowed: true,
    ctx: { kv: false, views: true, iz1Scheme: false, wing: false, seating: false, lights: true, wallLess: true, overview: false },
  },
  // 7..8: ⑥ 11座立牌
  {
    areaIdx: 5, code: '05A', short: '11座立牌阵列', viewLabel: '阵列全景',
    badge: '06 · 11 座沿窗立牌 · 阵列纵深',
    title: '沿窗 11 座均匀排布发光立牌矩阵（#01–#11 等弧长重采样）',
    desc: '保持首尾位置锚点不变，沿外弧高透玻璃幕墙等弧长精准均布 11 座 Ref04 无边双面发光立牌，呈现完整议题阵列与 5m 宽敞主通道。',
    tip: '💡 点击顶部「破浪炽峰 / 潮流现场」时，全部 11 座立牌 22 个画面同步换肤更新。',
    pos: b2t(1.39, -23.62, 1.58), tgt: b2t(19.6, -24.4, 1.86), fov: 52,
    zone: 'foyer', roofCut: false, pinMode: 'none', wallLessAllowed: true,
    ctx: { kv: false, views: true, iz1Scheme: false, wing: false, seating: false, lights: true, wallLess: true, overview: false },
  },
  {
    areaIdx: 5, code: '05B', short: '立牌正面特写', viewLabel: '正面特写',
    badge: '06 · 11 座沿窗立牌 · 正面特写',
    title: 'Ref04 发光立牌正面排版与 1200×2000px 工艺细节特写',
    desc: '近距离正视 1.05×1.75m（总高 2.00m）双面发光立牌，直检字号锐度、底光收口与新增 09–11 议题排版。',
    tip: '💡 点下方「看尺寸」可直接叠加 11 座立牌 1200×2000px 制作尺寸。',
    pos: b2t(15.2, -22.2, 1.62), tgt: b2t(16.0, -25.7, 1.18), fov: 52,
    zone: 'foyer', roofCut: false, pinMode: 'none', wallLessAllowed: true,
    ctx: { kv: false, views: true, iz1Scheme: false, wing: false, seating: false, lights: true, wallLess: true, overview: false },
  },
  // 9: ⑦ 封面打卡
  {
    areaIdx: 6, code: '06A', short: '封面打卡', viewLabel: '打卡装置',
    badge: '07 · 长廊尽头 · 杂志封面打卡区',
    title: '4.00×3.00m「我将 成为不可替代」步入式杂志封面打卡装置',
    desc: '4.00×3.00m 封面盒居中摆在长廊尽头。前框以 F3 侧墙为基准，两侧分别留约 62cm 和 63cm。',
    tip: '站进金色圆环，与左下角的懒熊落地标识合影。点击「我的封面」可用自己的照片制作纪念封面。',
    pos: b2t(26.66, -21.49, 1.56), tgt: b2t(33.1, -19.045, 1.55), fov: 52,
    zone: 'foyer', roofCut: false, pinMode: 'none', wallLessAllowed: true,
    ctx: { kv: false, views: true, iz1Scheme: false, wing: false, seating: false, lights: true, wallLess: true, overview: false },
  },
  // 10..12: ⑧ 主会场八翼 (default 07A pulled back to X=28.6 to show ALL 8 wings L1-L4 & R1-R4 completely!)
  {
    areaIdx: 7, code: '07A', short: '完整八翼全景', viewLabel: '完整八翼全景',
    badge: '08 · V11-B 主会场 · 完整八翼全景',
    title: '850㎡ 无柱主会场 · 18×5m 弧屏 × 完整左右八翼 × 黑曜烤漆舞台',
    desc: '后拉宏阔机位一眼尽收 18×5m 无边弧形主屏、左右全部 8 片错落延展翼屏（L1–L4 / R1–R4）、16 盏顶灯、侧墙跑马灯与前排 2 排白 VIP 共 370 席。',
    tip: '点「舞台」切换三种运动场景或六种灯光。下方可选择单人讲述、双人对谈或四人圆桌。',
    pos: b2t(26.35, 0, 3.07), tgt: b2t(5.15, 0, 2.64), fov: 52,
    zone: 'ballroom', roofCut: false, pinMode: 'none', wallLessAllowed: true,
    ctx: { kv: false, views: true, iz1Scheme: false, wing: true, seating: true, lights: true, wallLess: true, overview: false },
  },
  {
    areaIdx: 7, code: '07B', short: '45°舞台特写', viewLabel: '45°舞台特写',
    badge: '08 · V11-B 主会场 · 45° 舞台与八翼错落',
    title: '45° 高光黑曜烤漆舞台 · 台前斜坡 3D Logo & 论坛座席特写',
    desc: '近距离特写高光黑曜烤漆舞台倒影质感、台前斜坡 3D 发光 Logo 底座，以及「1v3 圆桌 / 1v1 对谈 / 主旨清台」三种舞台形态。',
    tip: '💡 按 S 键或点下方按钮依次对比 1v3 圆桌、1v1 对谈、主旨清台！',
    pos: b2t(13.65, -8.9, 2.48), tgt: b2t(4, -0.32, 2.1), fov: 52,
    zone: 'ballroom', roofCut: false, pinMode: 'none', wallLessAllowed: true,
    ctx: { kv: false, views: true, iz1Scheme: false, wing: true, seating: true, lights: true, wallLess: true, overview: false },
  },
  {
    areaIdx: 7, code: '07C', short: '舞台回望370席', viewLabel: '回望370席',
    badge: '08 · V11-B 主会场 · 舞台回望 370 席',
    title: '主舞台回望全景 · 前排 2 排白色 VIP × 370 席 & 双侧墙环抱',
    desc: '站在舞台前沿回望全场：前 2 排 24 席象牙白 VIP 单人沙发与大理石边几、后 18 排 342 席标准座与 2 轮椅及 2 陪同、FOH 控台一览无余。',
    tip: '💡 可切换「开灯看全貌」清晰检视全场座席通道与 F1/F3 疏散门洞比例。',
    pos: b2t(5.91, 0, 2.48), tgt: b2t(25, 0, 1.03), fov: 52,
    zone: 'ballroom', roofCut: false, pinMode: 'none', wallLessAllowed: true,
    ctx: { kv: false, views: true, iz1Scheme: false, wing: true, seating: true, lights: true, wallLess: true, overview: false },
  },
  // 13: ⑨ 侧墙跑马灯
  {
    areaIdx: 8, code: '08A', short: '侧墙跑马灯', viewLabel: '跑马灯特写',
    badge: '09 · V11-B 主会场 · 侧墙 12 条双轨跑马灯',
    title: '270° 环场侧墙 · 12 条双轨错落滚动球场跑马灯特写',
    desc: '左右两侧墙面上下错位排布 12 条 6:1 双轨跑马灯（上轨品牌中英文横向滚动、下轨潮流流光能量向外放射）。',
    tip: '💡 切换顶部「潮流现场」主题或下方「潮流字」时，跑马灯同步呈现黄绿赛场动效。',
    pos: b2t(28.28, -4.42, 1.95), tgt: b2t(19.3, -11.7, 2.78), fov: 52,
    zone: 'ballroom', roofCut: false, pinMode: 'none', wallLessAllowed: true,
    ctx: { kv: false, views: false, iz1Scheme: false, wing: true, seating: true, lights: true, wallLess: true, overview: false },
  },
  // 14..16: ⑩ B1酒会（09A 建筑摄影级后拉全景，完整展示 6.4×2.6m 主屏 + 左右金色长虹翼柱 + 8.6m 地台与酒桌氛围！）
  {
    areaIdx: 9, code: '09A', short: '酒会大厅', viewLabel: '酒会大厅',
    badge: '10 · B1 酒会 · 288㎡ 完整主屏与酒会大厅',
    title: 'LL(B1) 288㎡ 酒会厅 · 完整 6.40×2.60m 落地主屏 & 双翼灯柱',
    desc: '从入口一侧看向酒会南端。高脚桌与来宾构成前景，主屏和暖金长虹翼收住大厅纵深。',
    tip: '💡 点上方「门口签到台」可查看 B1 单入口封闭方案；点右下角蓝色玩偶可在酒会厅内自由散步！',
    pos: b2t(8.02, -53.23, -1.66), tgt: b2t(14.88, -63.21, -2.895), fov: 52,
    zone: 'cocktail', subZone: 'hall', roofCut: false, pinMode: 'none', wallLessAllowed: false,
    ctx: { kv: false, views: true, iz1Scheme: false, wing: false, seating: false, lights: true, wallLess: false, overview: false },
  },
  {
    areaIdx: 9, code: '09B', short: '门口签到台', viewLabel: '门口签到台',
    badge: '10 · B1 酒会 · 单入口签到桌与导视立牌',
    title: 'B1 单入口动线管控 · 东门封闭 + 2.60m 签到桌 + 西侧唯一入口立牌',
    desc: '封闭东侧门洞并置入 2.60×0.70m 胡桃木大理石长条签到桌与精致台牌（0.86×0.28m）；发光导视立牌面向旋转楼梯来向，精准引导宾客经西侧唯一入口步入酒会。',
    tip: '💡 点下方「看尺寸」查看 B1 签到桌 2.60×0.70m、台牌 0.86×0.28m 与导视立牌尺寸规范。',
    pos: b2t(14.48, -41.15, -2.84), tgt: b2t(15.05, -47.6, -3.24), fov: 52,
    zone: 'cocktail', subZone: 'vestibule', roofCut: false, pinMode: 'none', wallLessAllowed: false,
    ctx: { kv: false, views: true, iz1Scheme: false, wing: false, seating: false, lights: true, wallLess: false, overview: false },
  },
  {
    areaIdx: 9, code: '09C', short: '旋转楼梯', viewLabel: '旋转楼梯',
    badge: '10 · B1 酒会 · 26 级灯带旋转楼梯',
    title: 'B1 旋转楼梯直通酒会区（无阻打通下沉中庭）',
    desc: '沿着 26 级暖光旋梯下至 B1 签到前厅，再从西侧入口进入酒会。',
    tip: '💡 点上方「酒会大厅」或「门口签到台」查看 B1 酒会内部与单入口控流方案。',
    pos: b2t(14.97, -45.23, -2.86), tgt: b2t(11.53, -40.18, -2.34), fov: 52,
    zone: 'cocktail', subZone: 'vestibule', roofCut: false, pinMode: 'none', wallLessAllowed: false,
    ctx: { kv: false, views: true, iz1Scheme: false, wing: false, seating: false, lights: true, wallLess: false, overview: false },
  },
  // 17: ⑪ 全馆地图
  {
    areaIdx: 10, code: '10A', short: '全馆地图', viewLabel: '双层动线地图',
    badge: '11 · 全馆地图 · 双层剖切动线总览',
    title: '全馆双层动线总览 · VIP 暖金 / 观众电青 / B1 珊瑚橙',
    desc: '上帝视角俯瞰整栋酒店：1F 签到 → 互动区一 A/B → Beni 体验 → 11 座立牌 → 封面打卡 → 主会场八翼 → 旋转楼梯 → B1 酒会完整路线。',
    tip: '💡 直接点击画面上任意彩色标签，就能瞬间飞到那个地方！',
    pos: b2t(14, -64, 58), tgt: b2t(14, -24, -1), fov: 52,
    zone: 'overview', roofCut: true, pinMode: 'complex', overview: true, wallLessAllowed: false,
    ctx: { kv: false, views: false, iz1Scheme: false, wing: false, seating: false, lights: false, wallLess: false, overview: true },
  },
];

// Preserve the original 0–17 screen IDs used by pins, walkthroughs and deep links.
// The area list orders the three supplementary angles alongside their primary camera.
SLIDES.push(
  { ...SLIDES[6], code: '04B', short: '动态跟拍', viewLabel: '动态跟拍',
    title: 'Beni 全地形跟拍 · 外侧直线 / 尾端掉头 / 北侧单峰坡 / 推球入网实时追踪',
    pos: b2t(20.20, -21.90, 0.92), tgt: b2t(19.82, -19.45, 0.26) },
  { ...SLIDES[9], code: '06B', short: '封面斜角', viewLabel: '步入纵深',
    title: '杂志封面盒 · 前玻璃与后背板的净距',
    pos: b2t(28.92, -21.99, 1.51), tgt: b2t(32.97, -19.16, 1.48) },
  { ...SLIDES[14], code: '09D', short: '酒会舞台', viewLabel: '舞台近景',
    title: '酒会舞台 · 6.40×2.60m LED 与暖金长虹翼',
    pos: b2t(12.72, -57.97, -2.44), tgt: b2t(15.25, -65.29, -2.84) },
  { ...SLIDES[0], code:'01C', short:'街区鸟瞰',viewLabel:'街区鸟瞰', title:'外滩茂悦 · 周边街区',desc:'俯看酒店双塔、黄浦路和落客区。地图用于示意道路和楼宇关系，建筑表面及高度采用设计复原。',tip:'拖动画面环顾周边，点击酒店标记进入大堂。',pinMode:'arrival',
    pos:b2t(-197,58,125),tgt:b2t(-17,-25,38) },
);

// Narrow displays use a real camera gate. Vary the render aperture height
// and camera position, never the perspective FOV or the image proportions.
const narrowViews = {
  '01A': [1.02,'上海外滩茂悦大酒店','黄浦路 199 号  ·  黄浦江畔', [-135,20,50,-21,-18,35]],
  '01B': [.84,'正门落客区','从雨棚下穿过玻璃门厅',[-49,-46,1.76,-26,-32,4]],
  '01C': [.90,'街区鸟瞰','黄浦路 · 酒店双塔与周边街区',[-210,40,135,-23,-24,33]],
  '02A': [1.68,'大堂签到','1F  ·  24 米横屏与签到主屏',[-17.99,-24.20,1.85,-4.65,-28.65,3.41]],
  '02B': [.73,'签到台','4 × 3 米主屏  /  3.5 米接待台',[-12.86,-26.87,1.58,-4.656,-26.81,1.67]],
  '03A': [.84,'互动区一 A','F1 门前  ·  4 × 2.25 米落地屏',[11.95,-25.24,1.61,11.65,-19.35,1.47]],
  '03B': [1.05,'互动区一 B','主题展位  /  2026 年度热词墙',[11.96,-25.52,1.59,11.58,-19.68,1.51]],
  '04A': [1.39,'Beni 体育体验区','4.90 × 2.50 米  ·  直道、单峰坡与球门',[19.92,-24.69,2.64,19.44,-19.45,.42]],
  '04B': [.76,'车轮视角','单车跟拍  ·  每圈 15 秒'],
  '05A': [.78,'沿窗立牌','11 座双面灯箱  ·  沿幕墙等弧距排列',[1.18,-23.41,1.61,18,-25.6,1.66]],
  '05B': [.73,'议题立牌','净画面 1.05 × 1.75 米'],
  '06A': [.90,'我将成为不可替代','4 × 3 米  ·  步入式杂志封面'],
  '06B': [1.16,'封面盒侧视','落地标识与主题背景'],
  '07A': [.96,'主会场八翼全景','18 × 5 米弧形主屏  /  370 席',[34.35,0,3.64,5.15,0,2.65]],
  '07B': [1.16,'舞台侧视','黑曜烤漆台面与台前斜坡标志',[15.9,-8.8,2.4,4.35,0,2.26]],
  '07C': [.92,'舞台回望','24 席贵宾座  /  342 席标准座  /  2 轮椅及 2 陪同'],
  '08A': [.87,'双轨跑马灯','两侧共 12 条  ·  上轨品牌与下轨流光'],
  '09A': [.85,'酒会大厅','B1  ·  6.40 × 2.60 米主屏',[8.02,-53.23,-1.66,15.25,-64.78,-2.895]],
  '09B': [1.59,'酒会签到','B1  ·  东侧签到，西侧入场',[14.63,-40.90,-2.83,15.59,-47.35,-3.14]],
  '09C': [.86,'旋转楼梯','从大堂沿 26 级踏步下至酒会前厅'],
  '09D': [1.24,'酒会舞台','8.60 米地台与两侧长虹玻璃'],
  '10A': [1.15,'全馆动线','1F 大堂、长廊与主厅  /  B1 酒会区',[14,-61,74,14,-25,-1]],
};
for (const s of SLIDES) {
  const [ratio,heading,caption,pose] = narrowViews[s.code];
  Object.assign(s, { ratio,heading,caption });
  if (pose) {
    s.portraitPos = b2t(...pose.slice(0,3));
    s.portraitTgt = b2t(...pose.slice(3));
  }
}

export const GEO_PINS = [
  { kind: 'geo', cls: 'primary', icon: '📍', label: '上海外滩茂悦大酒店', sub: '正门 · 点击进大堂', pos: b2t(-24.0, -32.0, 12.5), slideIdx: 2 },
  { kind: 'geo', cls: '', icon: '🍸', label: '西楼 · 非常时髦 VUE Bar', sub: '33F 露台', pos: b2t(-30.0, 20.0, 62.5), fly: [[-58, -42, 30], [-24, -10, 22], 'exterior', '酒店建筑外观 · 西楼与落客门廊'] },
  { kind: 'geo', cls: '', icon: '🌉', label: '外白渡桥', sub: '西南 450m', pos: b2t(-108.0, -88.5, 13.5), fly: [[-72, -62, 16], [-108, -88.5, 5], 'exterior', '外白渡桥 × 苏州河口区位'] },
  { kind: 'geo', cls: '', icon: '🗼', label: '陆家嘴天际线', sub: '东方明珠 · 上海中心 · 金茂', pos: b2t(8.0, -164.0, 82.0), fly: [[-16, -24, 38], [12, -162, 26], 'exterior', '隔江直望浦东陆家嘴天际线'] },
  { kind: 'geo', cls: '', icon: '🏛️', label: '外滩万国建筑群', sub: '步行可达', pos: b2t(-106.0, -132.0, 32.0), fly: [[-66, -86, 26], [-108, -138, 12], 'exterior', '百年经典外滩建筑群'] },
];

export const COMPLEX_PINS = [
  { kind: 'zone', cls: 'audience', icon: '📝', label: '4×3m 纯净签到 & 24m横屏', sub: '1F大堂', pos: b2t(-7.5, -27.5, 4.2), slideIdx: 2 },
  { kind: 'zone', cls: 'vip', icon: '🥂', label: 'Bay 1 吧台', sub: 'VIP迎宾', pos: b2t(2.6, -21.0, 6.2), fly: [[4.5, -24.55, 1.62], [3.15, -20.6, 1.36], 'foyer', 'Bay 1 VIP 迎宾吧台'] },
  { kind: 'zone', cls: 'audience', icon: '✨', label: '互动区一 A/B', sub: '极简屏 / 热词墙', pos: b2t(11.63, -19.71, 2.2), slideIdx: 4 },
  { kind: 'zone', cls: 'vip', icon: '👑', label: 'VIP后绕 → F1', sub: '门扇内侧', pos: b2t(8.8, -16.8, 7.2), fly: [[9.45, -18.45, 1.62], [13.85, -18.30, 1.58], 'foyer', 'VIP 后绕专属通道 → F1 贵宾专口'] },
  { kind: 'zone', cls: 'coral', icon: '🤖', label: 'Beni 坡道体验区', sub: '4.9×2.50m', pos: b2t(19.83, -19.44, 2.2), slideIdx: 6 },
  { kind: 'zone', cls: 'audience', icon: '🪧', label: '沿窗 11 座立牌', sub: '#01–#11', pos: b2t(16.0, -25.6, 3.0), slideIdx: 7 },
  { kind: 'zone', cls: 'coral', icon: '🔒', label: 'F2 封闭控台', sub: 'FOH禁入', pos: b2t(18.6, -12.0, 8.0), fly: [[22.0, -4.0, 1.62], [20.0, -14.5, 1.45], 'ballroom', 'F2 门洞内部 FOH 控台封堵区'] },
  { kind: 'zone', cls: 'audience', icon: '📸', label: '4×3m 杂志封面打卡', sub: '我将成为不可替代', pos: b2t(33.09, -18.90, 4.1), slideIdx: 9 },
  { kind: 'zone', cls: 'audience', icon: '🚪', label: 'F3 观众入口', sub: '开扇约2.14m', pos: b2t(28.8, -14.2, 7.6), fly: [[27.0, -19.0, 1.62], [28.82, -14.66, 2.0], 'foyer', 'F3 观众主入口广场'] },
  { kind: 'zone', cls: 'primary', icon: '🏟️', label: 'V11-B 八翼主会场', sub: '18×5m弧屏 · 370席', pos: b2t(18.0, -3.5, 4.2), slideIdx: 10 },
  { kind: 'zone', cls: 'coral', icon: '🍸', label: 'B1 单入口酒会区', sub: '签到台 · 6.4×2.6m屏', pos: b2t(14.5, -51.0, 2.2), slideIdx: 14 },
];

export const TOUR_POS_PTS = [
  [-17.0, -31.2, 1.62],
  [-9.5,  -27.8, 1.62],
  [-1.2,  -23.8, 1.62],
  [8.4,   -24.8, 1.62],
  [16.8,  -23.8, 1.62],
  [25.25, -20.25, 1.62],
  [28.8,  -13.5, 1.62],
  [26.0,    0.0, 1.82],
  [25.5,    7.8, 1.68],
  [9.5,   -40.2, 1.62],
  [14.8,  -43.2, -2.88],
  [10.6,  -59.5, -2.88],
];
export const TOUR_TGT_PTS = [
  [-4.66, -26.81, 2.85],
  [-4.66, -26.81, 1.90],
  [11.2,  -21.6,  1.65],
  [11.75, -20.20, 1.55],
  [19.83, -19.44, 0.85],
  [32.85, -18.95, 1.58],
  [14.0,   -2.0,  2.05],
  [5.0,     0.0,  2.35],
  [9.5,    -5.5,  2.45],
  [11.8,  -40.2, -1.60],
  [15.4,  -47.2, -3.45],
  [16.4,  -63.5, -2.58],
];
export const TOUR_PHASES = [
  [0.00, 0.16, '1/8 · 1F 大堂 24m 横屏与纯净 4×3m 签到墙', 'lobby', 'none', 2],
  [0.16, 0.30, '2/8 · 互动区一 (方案A LED / 方案B 热词打卡墙)', 'foyer', 'none', 4],
  [0.30, 0.37, '3/8 · Beni 全地形坡道体验区', 'foyer', 'none', 6],
  [0.37, 0.44, '3/8 · 长廊沿窗 11 座发光立牌阵', 'foyer', 'none', 7],
  [0.44, 0.54, '4/8 · 长廊尽头「我将成为不可替代」杂志封面打卡', 'foyer', 'none', 9],
  [0.54, 0.72, '5/8 · 850㎡ V11-B 八翼主会场全景', 'ballroom', 'none', 10],
  [0.72, 0.82, '6/8 · 主会场 12 条侧墙双轨跑马灯', 'ballroom', 'none', 13],
  [0.82, 0.91, '7/8 · 26 级旋转楼梯 & B1 单入口签到台', 'cocktail', 'none', 15],
  [0.91, 1.01, '8/8 · LL(B1) 288㎡ 酒会主屏与方柱岛台', 'cocktail', 'none', 14],
];

// =========================================================================
// 3. FULL-COLOR ENGINEERING DIMENSION SPECS (V11-B PURE V2)
// =========================================================================
function ledFaceSpec({ pitchMm, faces }) {
  const meters = value => value.toFixed(3).replace(/(\.\d\d)0$/, '$1');
  const label = (part, value) => part ? part + ' ' + value : value;
  return {
    netSize: faces.map(([w, h, part]) => label(part, meters(w) + '×' + meters(h) + 'm')).join(' / '),
    pitch: 'P' + pitchMm.toFixed(1) + ' (' + pitchMm + 'mm)',
    physicalPixels: faces.map(([w, h, part]) => label(part,
      '≈ ' + Math.round(w * 1000 / pitchMm) + '×' + Math.round(h * 1000 / pitchMm))).join(' / '),
  };
}

export const DIMENSION_SPECS = [
  // 1F 大堂签到区
  {
    id: 'L01', zone: 'lobby', zoneLabel: '② 1F 抵店大堂与纯净签到区', scheme: 'all', cat: 'LED',
    name: '1F 大堂签到主屏 LED（纯净无翼版）', qty: '1 块',
    ...ledFaceSpec({pitchMm: 2.5, faces: [[4, 3, '']]}),
    master: '2400×1800', webProxy: '2048×1536',
    notes: '户内落地黑灯 LED，画面比例 4∶3',
    posB: [-4.66, -26.81, 3.35], camB: [-11.2, -27.2, 1.62], tgtB: [-4.66, -27.2, 1.85], slideIdx: 3,
  },
  {
    id: 'L03', zone: 'lobby', zoneLabel: '② 1F 抵店大堂与纯净签到区', scheme: 'all', cat: 'BUILD',
    name: '1F 主签到接待台', qty: '1 座',
    netSize: '3.50×0.80m，高 1.064m',
    master: '', webProxy: '',
    notes: '前牌 1.22×0.16m，字面 0.936×0.064m，胡桃木格栅、人造白大理石、底部暖光灯带',
    posB: [-6.32, -27.20, 1.25], camB: [-11.2, -27.2, 1.62], tgtB: [-6.35, -27.2, 1.10], slideIdx: 3,
  },
  {
    id: 'L04', zone: 'lobby', zoneLabel: '② 1F 抵店大堂与纯净签到区', scheme: 'all', cat: 'LED',
    name: '大堂挑空 24m 横条 LED 巨屏', qty: '1 条',
    ...ledFaceSpec({pitchMm: 2.5, faces: [[24.08, 0.905407, '']]}),
    master: '4800×200', webProxy: '4096×154',
    notes: '亮面底标高 6.242m，含饰边高 1.10m。4800×200 为原稿，交付须按实际箱体适配',
    posB: [-4.169, -32.00, 6.695], camB: [-17.99, -24.20, 1.85], tgtB: [-4.65, -28.65, 3.41], slideIdx: 2,
  },
  {
    id: 'L05', zone: 'lobby', zoneLabel: '② 1F 抵店大堂与纯净签到区', scheme: 'all', cat: 'PRINT',
    name: '大堂落地发光导视立柱', qty: '2 座',
    netSize: '单面 0.75×1.00m',
    master: '按 3∶4 重出', webProxy: '1024×1365',
    notes: '总高 2.18m，原 1200×3600 与净画面比例不符',
    posB: [-4.85, -20.55, 2.25], camB: [-8.94, -22.46, 1.57], tgtB: [-4.85, -20.55, 1.40], slideIdx: 2,
  },
  // 1F 策展长廊与互动区
  {
    id: 'F01', zone: 'foyer', zoneLabel: '③–⑥ 1F 策展长廊 · 双互动区 / 11立牌 / 封面打卡', scheme: 'all', cat: 'PRINT',
    name: 'Bay 1 迎宾吧台入口双面灯箱', qty: '1 座',
    netSize: '单面 0.80×1.60m',
    master: '1000×2000', webProxy: '1000×2000',
    notes: '整架 1.18×0.36×2.311m。吧台包络 1.275×3.420m，台面高 0.955m',
    posB: [3.90, -20.60, 2.38], camB: [4.5, -24.55, 1.62], tgtB: [3.15, -20.6, 1.36], slideIdx: 4,
  },
  {
    id: 'F02A', zone: 'foyer', zoneLabel: '③–⑥ 1F 策展长廊 · 双互动区 / 11立牌 / 封面打卡', scheme: 'iz1a', cat: 'LED',
    name: '互动区一 [方案A] · 极简落地 LED 大屏', qty: '1 套',
    ...ledFaceSpec({pitchMm: 2, faces: [[4, 2.25, '']]}),
    master: '3840×2160', webProxy: '1920×1080',
    notes: '亮面底标高 0.39m。距 F1 门槛 3.033m，距已开启门扇最近 1.799m',
    posB: [11.65, -19.35, 2.85], camB: [9.2, -25.2, 1.62], tgtB: [11.65, -19.35, 1.50], slideIdx: 4, iz1Scheme: 'a',
  },
  {
    id: 'F02B', zone: 'foyer', zoneLabel: '③–⑦ 1F 策展长廊 · 互动区一A/B / Beni / 11立牌 / 封面打卡', scheme: 'iz1b', cat: 'BUILD',
    name: '互动区一 [方案B] · 展位 & 2026 热词打卡墙', qty: '1 套',
    netSize: '展位 4.90×1.85×3.00m；磁贴墙 2.20×2.25m；左屏 2.24×2.10m',
    pitch: '待供应商确认', physicalPixels: '待供应商确认',
    master: '磁贴图稿 2048×2048；左屏待供应商确认', webProxy: '磁贴墙 2048×2048；左屏 1600×1500',
    notes: '右墙 14 块磁贴。距 F1 门槛 2.791m，距开扇最近 1.556m，转角须现场复尺',
    posB: [11.63, -19.71, 3.18], camB: [9.0, -25.0, 1.62], tgtB: [11.63, -19.71, 1.56], slideIdx: 5, iz1Scheme: 'b',
  },
  {
    id: 'F03', zone: 'foyer', zoneLabel: '③–⑦ 1F 策展长廊 · 互动区一A/B / Beni / 11立牌 / 封面打卡', scheme: 'all', cat: 'BUILD',
    name: '互动区二 · Beni 直线+缓坡闭环体验区', qty: '1 套 + 1 台动态 Beni',
    netSize: '整垫 4.90×2.50m；北道缓坡 2.24×0.78m（高 16.5cm）；迷你球门 0.76×0.54×0.42m',
    master: '', webProxy: '整垫 2048×1024；铭牌 900×1800',
    notes: '逆时针闭环：中轴 6 颗体育球一字隔离带（网球 Ø18cm / 5 号足球 Ø22cm / 7 号篮球 Ø24.6cm）→ 外侧直线赛道 → 绕尾球 180° 调头 → 北侧 16.5cm（13°）舒缓拱坡 → 下坡推足球入网（含 GOAL 灯带），西侧铭牌 0.55×1.10m，净画面 0.51×1.04m，含座总高 1.163m',
    posB: [19.83, -19.44, 1.55], camB: [20.15, -23.55, 1.56], tgtB: [19.72, -19.45, 0.25], slideIdx: 6,
  },
  {
    id: 'F04', zone: 'foyer', zoneLabel: '③–⑦ 1F 策展长廊 · 互动区一A/B / Beni / 11立牌 / 封面打卡', scheme: 'all', cat: 'PRINT',
    name: '沿窗 11 座均匀排布发光立牌 (#01–#11)', qty: '11 座 (22 面)',
    netSize: '单面净画面 1.05×1.75m',
    master: '1200×2000', webProxy: '#01–08 1080×1800，#09–11 1200×2000',
    notes: '总高 2.00m，11 座共 22 面。沿幕墙等弧长排布，双面哑黑框卡布灯箱',
    posB: [16.20, -25.60, 2.22], camB: [15.2, -22.2, 1.62], tgtB: [16.0, -25.7, 1.18], slideIdx: 7,
  },
  {
    id: 'F05', zone: 'foyer', zoneLabel: '③–⑦ 1F 策展长廊 · 互动区一A/B / Beni / 11立牌 / 封面打卡', scheme: 'all', cat: 'BUILD',
    name: '尽头「我将成为不可替代」杂志封面打卡盒', qty: '1 套',
    netSize: '宽 4.00m，高 3.00m，进深 1.819m',
    master: '背墙 2400×1800', webProxy: '前框 2400×1800，背墙 1800×1350',
    notes: '前框至后墙约 1.614m，背画面 3.92×2.79m。两侧净距约 0.62 / 0.63m。台上左侧落地标识 1400×280×470 mm',
    posB: [33.09, -18.90, 3.35], camB: [26.2, -21.0, 1.62], tgtB: [32.85, -18.95, 1.50], slideIdx: 9,
  },
  // 1F 主会场（V11-B 八翼定稿）
  {
    id: 'B01', zone: 'ballroom', zoneLabel: '⑧–⑨ 1F 850㎡ V11-B 八翼主会场', scheme: 'all', cat: 'LED',
    name: '主舞台 18×5m 弧形主屏 LED', qty: '1 块',
    ...ledFaceSpec({pitchMm: 2.5, faces: [[18, 5, '弧面']]}),
    master: '全馆 4408×1224，运动 7200×2000', webProxy: '全馆 4096×1137，运动 3240×900',
    notes: '按净弧长计宽，下沿离地 0.52m，黑灯 SMD 柔性弧屏',
    posB: [2.85, 0.0, 5.75], camB: [28.6, 0.0, 2.38], tgtB: [5.2, 0.0, 2.52], slideIdx: 10,
  },
  {
    id: 'B02', zone: 'ballroom', zoneLabel: '⑧–⑨ 1F 850㎡ V11-B 八翼主会场', scheme: 'all', cat: 'BUILD',
    name: '三层黑曜烤漆弧形主舞台', qty: '1 座',
    netSize: '顶层宽 15.791m，深 5.73m，高 0.50m',
    master: '', webProxy: '',
    notes: '底层 16.30×6.39m，中层 15.86×6.06m。层面标高 0.168 / 0.336 / 0.500m',
    posB: [6.80, 6.20, 0.45], camB: [13.2, -8.4, 1.68], tgtB: [5.4, 1.0, 2.15], slideIdx: 11,
  },
  {
    id: 'B03', zone: 'ballroom', zoneLabel: '⑧–⑨ 1F 850㎡ V11-B 八翼主会场', scheme: 'v11b', cat: 'BUILD',
    name: '台前斜坡发光 Logo 底座', qty: '1 座',
    netSize: '宽 2.40m，深 1.35m，高 0.50m',
    master: '', webProxy: '',
    notes: '立体字 1.73×0.25m，哑黑斜坡木作、亚克力发光字',
    posB: [7.50, 0, 0.55], camB: [13.2, -8.4, 1.68], tgtB: [7.42, 0.0, 0.4], slideIdx: 11,
  },
  {
    id: 'B07', zone: 'ballroom', zoneLabel: '⑧–⑨ 1F 850㎡ V11-B 八翼主会场', scheme: 'v11b', cat: 'LED',
    name: '[V11-B] 左侧错落四翼 LED (L1–L4)', qty: '4 条',
    ...ledFaceSpec({pitchMm: 2.5, faces: [[3.077691, 0.5, 'L1'], [4.896527, 0.75, 'L2'], [3.575832, 0.5, 'L3'], [4.528114, 0.68, 'L4']]}),
    master: 'L1/L3 2048×256，L2/L4 2048×384', webProxy: 'L1/L3 2048×256，L2/L4 2048×384',
    notes: '全馆版按原稿，三款运动版按各翼理论点阵单独出图',
    posB: [7.20, -8.80, 4.10], camB: [28.6, 0.0, 2.38], tgtB: [7.2, -9.4, 2.8], slideIdx: 10,
  },
  {
    id: 'B08', zone: 'ballroom', zoneLabel: '⑧–⑨ 1F 850㎡ V11-B 八翼主会场', scheme: 'v11b', cat: 'LED',
    name: '[V11-B] 右侧错落四翼 LED (R1–R4)', qty: '4 条',
    ...ledFaceSpec({pitchMm: 2.5, faces: [[4.455783, 0.5, 'R1'], [2.949076, 0.5, 'R2'], [4.947692, 0.75, 'R3'], [4.083555, 0.66, 'R4']]}),
    master: 'R1/R2 2048×256，R3/R4 2048×384', webProxy: 'R1/R2 2048×256，R3/R4 2048×384',
    notes: '全馆版按原稿，三款运动版按各翼理论点阵单独出图',
    posB: [7.20, 8.80, 4.10], camB: [28.6, 0.0, 2.38], tgtB: [7.2, 9.4, 2.8], slideIdx: 10,
  },
  {
    id: 'B09', zone: 'ballroom', zoneLabel: '⑧–⑨ 1F 850㎡ V11-B 八翼主会场', scheme: 'v11b', cat: 'LED',
    name: '[V11-B] 侧墙双轨错落跑马灯 ×12 条', qty: '12 条 (6上+6下)',
    ...ledFaceSpec({pitchMm: 2.5, faces: [[2.6, 0.5, '8 条'], [1.8, 0.5, '2 条'], [3, 0.5, '2 条']]}),
    master: '1200×200 每循环', webProxy: '1200×200',
    notes: '上下共 12 条，6∶1 无缝横向滚动母版',
    posB: [22.716, -12.343, 3.60], camB: [34.5, 7.8, 1.72], tgtB: [16.5, -7.2, 2.55], slideIdx: 13,
  },
  {
    id: 'B10', zone: 'ballroom', zoneLabel: '⑧–⑨ 1F 850㎡ V11-B 八翼主会场', scheme: 'all', cat: 'SEAT',
    name: '主会场座席总控（精确 370 席）', qty: '总计 370 席',
    netSize: 'VIP 排距 1.38m，标准排距约 1.03m',
    master: '', webProxy: '',
    notes: '24 VIP、342 标准、2 轮椅及 2 陪同。纵向过道约 1.811m，R9–10 横向通道约 1.903m',
    posB: [15.80, -3.20, 0.72], camB: [6.2, 0.0, 2.18], tgtB: [24.5, 0.0, 1.20], slideIdx: 12,
  },
  {
    id: 'B11', zone: 'ballroom', zoneLabel: '⑧–⑨ 1F 850㎡ V11-B 八翼主会场', scheme: 'all', cat: 'BUILD',
    name: 'F2 封闭 FOH 音视频导播控台', qty: '1 套',
    netSize: '围挡 4.454×1.629×1.15m',
    master: '', webProxy: '',
    notes: 'F2 封闭。含设备总包络 4.454×3.758×1.246m',
    posB: [19.85, -13.10, 1.45], camB: [22.5, -5.0, 1.62], tgtB: [19.85, -13.1, 1.1], slideIdx: 12,
  },
  // B1 酒会区
  {
    id: 'C00', zone: 'cocktail', subZone: 'vestibule', zoneLabel: '⑩ B1 旋转楼梯 & LL 288㎡ 单入口酒会厅', scheme: 'all', cat: 'BUILD',
    name: 'B1 单入口门口长条签到桌 & 封闭东门', qty: '1 套',
    netSize: '签到桌 2.60×0.70m，高 1.00m',
    master: '', webProxy: '台牌 1600×520',
    notes: '台牌 0.86×0.28m。东侧门封闭，西侧为唯一入口',
    posB: [17.60, -46.70, -3.15], camB: [14.6, -42.5, -2.85], tgtB: [17.6, -46.7, -3.6], slideIdx: 15,
  },
  {
    id: 'C01', zone: 'cocktail', subZone: 'vestibule', zoneLabel: '⑩ B1 旋转楼梯 & LL 288㎡ 单入口酒会厅', scheme: 'all', cat: 'PRINT',
    name: 'B1 西侧唯一入口发光导视立牌', qty: '1 座',
    netSize: '净画面 0.60×1.65m',
    master: '1080×2400', webProxy: '1080×2400',
    notes: '总高 2.203m，UV 喷绘、哑黑金属框，指向西侧唯一入口',
    posB: [13.95, -47.15, -2.25], camB: [14.6, -42.5, -2.85], tgtB: [13.95, -47.15, -3.3], slideIdx: 15,
  },
  {
    id: 'C02', zone: 'cocktail', subZone: 'hall', zoneLabel: '⑩ B1 旋转楼梯 & LL 288㎡ 单入口酒会厅', scheme: 'all', cat: 'LED',
    name: 'B1 酒会厅南墙主舞台 LED 巨幕', qty: '1 块',
    ...ledFaceSpec({pitchMm: 2.5, faces: [[6.4, 2.6, '']]}),
    master: '2560×1040', webProxy: '2560×1040',
    notes: '地台 8.60×2.60m，高 0.34m。屏顶距跌级 21.5cm，距轨底 18.5cm。含翼饰边最小余量约 9.5cm',
    posB: [15.25, -65.29, -1.18], camB: [12.2, -58.2, -2.66], tgtB: [15.25, -65.29, -2.72], slideIdx: 14,
  },
  {
    id: 'C03', zone: 'cocktail', subZone: 'hall', zoneLabel: '⑩ B1 旋转楼梯 & LL 288㎡ 单入口酒会厅', scheme: 'all', cat: 'PRINT',
    name: 'B1 东墙品牌合影打卡墙', qty: '1 面',
    netSize: '宽 4.92m，高 3.06m',
    master: '分面重排（原 4960×3100）', webProxy: '',
    notes: '深 0.62m。木饰 2.26×2.78m，玻璃 2.22×2.76m，按分面拆图',
    posB: [22.88, -56.80, -1.25], camB: [16.5, -55.5, -2.88], tgtB: [22.88, -56.8, -2.7], slideIdx: 14,
  },
  {
    id: 'C04', zone: 'cocktail', subZone: 'hall', zoneLabel: '⑩ B1 旋转楼梯 & LL 288㎡ 单入口酒会厅', scheme: 'all', cat: 'BUILD',
    name: 'B1 3.6×3.6m 环柱岛台 & 14 桌酒桌', qty: '1 套 + 14 桌',
    netSize: '岛台 3.60×3.60×0.90m；柱顶单屏 0.82×0.205m',
    pitch: '待供应商确认', physicalPixels: '待供应商确认',
    master: '柱顶屏按 4∶1 适配', webProxy: '柱顶屏 1280×320',
    notes: '含套圈高 0.936m，柱顶屏 4 面，点距与拼箱由供应商确认。黄铜高脚桌 14 组，桌面 Ø0.65m，高 1.05m',
    posB: [15.25, -57.35, -1.30], camB: [8.8, -50.2, -2.88], tgtB: [15.25, -57.35, -2.7], slideIdx: 14,
  },
];

// =========================================================================
// 4. DEFAULT MANIFEST & NAVIGATION POLYGONS / SINGLE-WEST-DOOR B1 WAYPOINTS
// =========================================================================
// Generated by scripts/qa/sync_manifest_CX.py after a Blender export.
export function buildDefaultTotems11() { return structuredClone(DEFAULT_MANIFEST.totems); }
export const DEFAULT_MANIFEST = {
  version: "V11B_PURE_V3",
  totems: [{"id":1,"x":3.8837,"y":-26.6869,"rot":0.11373},{"id":2,"x":6.486,"y":-26.6259,"rot":0.14488},{"id":3,"x":9.0839,"y":-26.48,"rot":0.17968},{"id":4,"x":11.6764,"y":-26.2508,"rot":0.21627},{"id":5,"x":14.2562,"y":-25.9038,"rot":0.2471},{"id":6,"x":16.8369,"y":-25.5631,"rot":0.23524},{"id":7,"x":19.4187,"y":-25.2314,"rot":0.22296},{"id":8,"x":22.0027,"y":-24.9172,"rot":0.25658},{"id":9,"x":24.5437,"y":-24.3624,"rot":0.37393},{"id":10,"x":27.0447,"y":-23.6523,"rot":0.43709},{"id":11,"x":29.5046,"y":-22.8009,"rot":0.40908}],
  iz1a: {"cx":11.65,"cy":-19.35,"hw":2.06,"hd":0.32,"rot":0.1309,"minZ":0.0,"maxZ":2.666},
  iz1b: {"cx":11.6307,"cy":-19.7124,"hw":2.45,"hd":0.925,"rot":0.1309,"minZ":0.0,"maxZ":3.0},
  beniZone: {"cx":19.4317,"cy":-19.4921,"hw":2.8931,"hd":1.295,"rot":0.1431,"minZ":0.0,"maxZ":1.163},
  beniRamp: {"cx":19.8258,"cy":-19.4353,"rot":0.1431,"uMin":-0.86,"uMax":1.38,"v":0.76,"peakH":0.165,"matTopZ":0.045,"topWidth":0.7,"baseWidth":0.78,"robotLocalForward":"+X","robot01RestU":-1.18,"robot01RestV":-0.68,"robot01RestPos":[18.7548,-20.2766,0.045],"samples":[{"u":-0.86,"z":0.045,"wx":18.8662,"wy":-18.8057,"wz":0.045},{"u":-0.82,"z":0.045519,"wx":18.9058,"wy":-18.8,"wz":0.045519},{"u":-0.78,"z":0.047068,"wx":18.9454,"wy":-18.7943,"wz":0.047068},{"u":-0.74,"z":0.04963,"wx":18.985,"wy":-18.7886,"wz":0.04963},{"u":-0.7,"z":0.05317,"wx":19.0246,"wy":-18.7829,"wz":0.05317},{"u":-0.66,"z":0.057645,"wx":19.0642,"wy":-18.7772,"wz":0.057645},{"u":-0.62,"z":0.062999,"wx":19.1038,"wy":-18.7715,"wz":0.062999},{"u":-0.58,"z":0.069164,"wx":19.1433,"wy":-18.7658,"wz":0.069164},{"u":-0.54,"z":0.076062,"wx":19.1829,"wy":-18.7601,"wz":0.076062},{"u":-0.5,"z":0.083607,"wx":19.2225,"wy":-18.7544,"wz":0.083607},{"u":-0.46,"z":0.091705,"wx":19.2621,"wy":-18.7487,"wz":0.091705},{"u":-0.42,"z":0.100252,"wx":19.3017,"wy":-18.743,"wz":0.100252},{"u":-0.38,"z":0.109142,"wx":19.3413,"wy":-18.7373,"wz":0.109142},{"u":-0.34,"z":0.118263,"wx":19.3809,"wy":-18.7316,"wz":0.118263},{"u":-0.3,"z":0.1275,"wx":19.4205,"wy":-18.7259,"wz":0.1275},{"u":-0.26,"z":0.136737,"wx":19.4601,"wy":-18.7201,"wz":0.136737},{"u":-0.22,"z":0.145858,"wx":19.4997,"wy":-18.7144,"wz":0.145858},{"u":-0.18,"z":0.154748,"wx":19.5393,"wy":-18.7087,"wz":0.154748},{"u":-0.14,"z":0.163295,"wx":19.5788,"wy":-18.703,"wz":0.163295},{"u":-0.1,"z":0.171393,"wx":19.6184,"wy":-18.6973,"wz":0.171393},{"u":-0.06,"z":0.178938,"wx":19.658,"wy":-18.6916,"wz":0.178938},{"u":-0.02,"z":0.185836,"wx":19.6976,"wy":-18.6859,"wz":0.185836},{"u":0.02,"z":0.192001,"wx":19.7372,"wy":-18.6802,"wz":0.192001},{"u":0.06,"z":0.197355,"wx":19.7768,"wy":-18.6745,"wz":0.197355},{"u":0.1,"z":0.20183,"wx":19.8164,"wy":-18.6688,"wz":0.20183},{"u":0.14,"z":0.20537,"wx":19.856,"wy":-18.6631,"wz":0.20537},{"u":0.18,"z":0.207932,"wx":19.8956,"wy":-18.6574,"wz":0.207932},{"u":0.22,"z":0.209481,"wx":19.9352,"wy":-18.6517,"wz":0.209481},{"u":0.26,"z":0.21,"wx":19.9748,"wy":-18.646,"wz":0.21},{"u":0.3,"z":0.209481,"wx":20.0143,"wy":-18.6403,"wz":0.209481},{"u":0.34,"z":0.207932,"wx":20.0539,"wy":-18.6346,"wz":0.207932},{"u":0.38,"z":0.20537,"wx":20.0935,"wy":-18.6289,"wz":0.20537},{"u":0.42,"z":0.20183,"wx":20.1331,"wy":-18.6232,"wz":0.20183},{"u":0.46,"z":0.197355,"wx":20.1727,"wy":-18.6175,"wz":0.197355},{"u":0.5,"z":0.192001,"wx":20.2123,"wy":-18.6118,"wz":0.192001},{"u":0.54,"z":0.185836,"wx":20.2519,"wy":-18.6061,"wz":0.185836},{"u":0.58,"z":0.178938,"wx":20.2915,"wy":-18.6004,"wz":0.178938},{"u":0.62,"z":0.171393,"wx":20.3311,"wy":-18.5946,"wz":0.171393},{"u":0.66,"z":0.163295,"wx":20.3707,"wy":-18.5889,"wz":0.163295},{"u":0.7,"z":0.154748,"wx":20.4103,"wy":-18.5832,"wz":0.154748},{"u":0.74,"z":0.145858,"wx":20.4499,"wy":-18.5775,"wz":0.145858},{"u":0.78,"z":0.136737,"wx":20.4894,"wy":-18.5718,"wz":0.136737},{"u":0.82,"z":0.1275,"wx":20.529,"wy":-18.5661,"wz":0.1275},{"u":0.86,"z":0.118263,"wx":20.5686,"wy":-18.5604,"wz":0.118263},{"u":0.9,"z":0.109142,"wx":20.6082,"wy":-18.5547,"wz":0.109142},{"u":0.94,"z":0.100252,"wx":20.6478,"wy":-18.549,"wz":0.100252},{"u":0.98,"z":0.091705,"wx":20.6874,"wy":-18.5433,"wz":0.091705},{"u":1.02,"z":0.083607,"wx":20.727,"wy":-18.5376,"wz":0.083607},{"u":1.06,"z":0.076062,"wx":20.7666,"wy":-18.5319,"wz":0.076062},{"u":1.1,"z":0.069164,"wx":20.8062,"wy":-18.5262,"wz":0.069164},{"u":1.14,"z":0.062999,"wx":20.8458,"wy":-18.5205,"wz":0.062999},{"u":1.18,"z":0.057645,"wx":20.8854,"wy":-18.5148,"wz":0.057645},{"u":1.22,"z":0.05317,"wx":20.9249,"wy":-18.5091,"wz":0.05317},{"u":1.26,"z":0.04963,"wx":20.9645,"wy":-18.5034,"wz":0.04963},{"u":1.3,"z":0.047068,"wx":21.0041,"wy":-18.4977,"wz":0.047068},{"u":1.34,"z":0.045519,"wx":21.0437,"wy":-18.492,"wz":0.045519},{"u":1.38,"z":0.045,"wx":21.0833,"wy":-18.4863,"wz":0.045}]},
  magBox: {"cx":33.1358,"cy":-19.019,"hw":2.0,"hd":0.9095,"rot":1.93534,"minZ":0.0,"maxZ":3.0,"backCx":33.8295,"backCy":-18.7543,"frontCx":32.3159,"frontCy":-19.3318},
  b1WestReturn: {"cx":13.725,"cy":-48.6,"hw":0.85,"hd":0.14,"rot":0,"minZ":-4.5,"maxZ":-0.8},
  b1EastDoorClosed: {"cx":18.45,"cy":-48.6,"hw":2.525,"hd":0.16,"rot":0.0,"minZ":-4.5,"maxZ":-0.8},
  b1CheckinTable: {"cx":17.6,"cy":-46.7,"hw":1.3,"hd":0.35,"rot":0.0,"minZ":-4.5,"maxZ":-3.186},
  b1Wayfinding: {"cx":13.95,"cy":-47.15,"hw":0.36,"hd":0.24,"rot":0.1508,"minZ":-4.5,"maxZ":-2.297},
};

export const STAIR_CX = 11.5;
export const STAIR_CY = -40.2;
export const STAIR_ANG0 = Math.PI * 15 / 180;
export const STAIR_SPAN = Math.PI * 285 / 180;

export const NAV_POLY_BALLROOM = [
  [10.56,-16.05],[9.83,-16.16],[9.7,-14.61],[8.02,-13.89],[6.32,-12.91],[4.87,-11.84],
  [3.51,-10.51],[2.55,-9.3],[1.68,-7.89],[0.97,-6.32],[0.45,-4.65],[0.11,-2.87],
  [0.0,-1.0],[0.12,1.28],[0.51,3.22],[1.12,4.94],[2.0,6.62],[3.09,8.16],[4.31,9.5],[5.29,10.35],
  [35.17,10.35],[36.29,9.57],[37.28,8.75],[38.3,7.74],[39.17,6.7],[40.37,4.9],[40.92,3.84],
  [41.52,2.44],[42.02,0.87],[42.39,-1.16],[42.33,-3.33],[41.85,-6.0],[41.25,-7.74],[40.44,-9.3],
  [39.3,-11.02],[38.65,-11.81],[36.96,-13.45],[35.17,-14.73],[34.05,-11.65],[29.95,-13.21],
  [30.39,-14.01],[26.94,-15.28],[25.66,-11.43],[21.07,-12.99],[22.09,-15.53],[18.11,-16.6],
  [17.66,-13.56],[16.98,-10.08],[12.87,-10.92],[13.52,-14.4],[13.65,-15.61],
];

export const NAV_POLY_FOYER = [
  [-2.88,-21.28],[-2.61,-20.21],[-2.8,-18.94],[-1.39,-18.03],[-0.57,-16.88],[-0.02,-16.34],
  [0.99,-16.67],[0.99,-13.71],[3.57,-10.83],[5.1,-12.1],[6.98,-13.34],[9.68,-14.61],
  [9.83,-16.14],[13.65,-15.61],[14.22,-18.14],[18.41,-17.3],[18.11,-16.6],[22.09,-15.53],
  [22.62,-17.54],[27.21,-15.97],[26.94,-15.28],[30.39,-14.01],[31.35,-16.9],[35.45,-15.33],
  [35.69,-15.31],[37.97,-19.85],[35.59,-20.99],[33.14,-21.99],[30.64,-22.88],[28.11,-23.69],
  [25.77,-24.56],[23.11,-25.19],[20.50,-25.55],[17.89,-25.84],[15.31,-26.19],[12.73,-26.57],
  [10.14,-26.85],[7.54,-27.03],[4.93,-27.12],[2.32,-27.11],[-0.28,-26.96],[-2.85,-26.45],
];

export const WALK_SHAPES_1F = [
  { kind: 'poly', pts: NAV_POLY_BALLROOM, indoor: true, zones: ['ballroom'] },
  { kind: 'poly', pts: NAV_POLY_FOYER, indoor: true, zones: ['foyer', 'lobby'] },
  { kind: 'obb', cx: -9.65, cy: -32.02, hw: 8.90, hd: 12.18, rot: 0, indoor: true, zones: ['lobby', 'foyer'] },
  { kind: 'obb', cx: -1.45, cy: -22.88, hw: 2.95, hd: 3.02, rot: 0, indoor: true, zones: ['lobby', 'foyer'] },
  { kind: 'obb', cx: 5.52, cy: -41.02, hw: 9.52, hd: 3.34, rot: 0, indoor: true, zones: ['lobby', 'foyer'] },
  { kind: 'obb', cx: 11.83, cy: -15.93, hw: 1.25, hd: 1.35, rot: 0.119, indoor: true, zones: ['foyer'] },
  { kind: 'obb', cx: 28.82, cy: -14.66, hw: 1.32, hd: 1.35, rot: 0.358, indoor: true, zones: ['foyer'] },
  { kind: 'obb', cx: -18.75, cy: -27.2, hw: 0.70, hd: 1.70, rot: 0, indoor: false, zones: ['exterior'] },
  { kind: 'obb', cx: -18.75, cy: -36.8, hw: 0.70, hd: 1.70, rot: 0, indoor: false, zones: ['exterior'] },
  { kind: 'obb', cx: -28.9, cy: -32.5, hw: 10.6, hd: 13.0, rot: 0, indoor: false, zones: ['exterior'] },
];

// B1 SINGLE WEST ENTRANCE ONLY (East doorway 19.35, -48.65 permanently closed!)
export const WALK_SHAPES_LL = [
  { kind: 'obb', cx: 12.6, cy: -41.8, hw: 2.50, hd: 2.35, rot: 0, indoor: true },
  { kind: 'obb', cx: 15.5, cy: -44.80, hw: 10.20, hd: 3.95, rot: 0, indoor: true },
  { kind: 'obb', cx: 11.15, cy: -48.65, hw: 1.55, hd: 1.65, rot: 0, indoor: true }, // Single West Entrance (Lujiazui)
  { kind: 'obb', cx: 15.25, cy: -57.28, hw: 7.80, hd: 8.65, rot: 0, indoor: true },
];

export const NAV_WAYPOINTS = [
  { id: 'porte',  x: -25.0, y: -32.0, z: 0.0 },
  { id: 'doorN',  x: -18.8, y: -27.2, z: 0.0 },
  { id: 'doorS',  x: -18.8, y: -36.8, z: 0.0 },
  { id: 'lobW',   x: -14.5, y: -32.0, z: 0.0 },
  { id: 'lobN',   x: -8.5,  y: -24.2, z: 0.0 },
  { id: 'lobS',   x: -8.5,  y: -38.5, z: 0.0 },
  { id: 'lobGal', x: -3.35, y: -35.8, z: 0.0 },
  { id: 'lobPin', x: -3.35, y: -37.95, z: 0.0 },
  { id: 'stW',    x: 3.5,   y: -40.2, z: 0.0 },
  { id: 'stS',    x: 9.5,   y: -43.5, z: 0.0 },
  { id: 'stE',    x: 14.4,  y: -41.5, z: 0.0 },
  ...Array.from({ length: 10 }, (_, si) => {
    const frac = si / 9;
    const a = STAIR_ANG0 + frac * STAIR_SPAN;
    return {
      id: si === 0 ? 'stTop' : (si === 9 ? 'stBot' : `stS${si}`),
      x: +(STAIR_CX + Math.cos(a) * 1.72).toFixed(3),
      y: +(STAIR_CY + Math.sin(a) * 1.72).toFixed(3),
      z: +(-frac * 4.50).toFixed(3),
    };
  }),
  { id: 'llLand', x: 12.6,  y: -44.2,  z: -4.50 },
  { id: 'llCorrW',x: 11.15, y: -46.8,  z: -4.50 },
  { id: 'b1DoorW',x: 11.15, y: -49.2,  z: -4.50 }, // Single West Entrance ONLY!
  { id: 'b1NW',   x: 12.6,  y: -53.2,  z: -4.50 },
  { id: 'b1NE',   x: 17.9,  y: -53.2,  z: -4.50 },
  { id: 'b1SW',   x: 12.6,  y: -61.5,  z: -4.50 },
  { id: 'b1SE',   x: 17.9,  y: -61.5,  z: -4.50 },
  { id: 'foyIn',  x: -1.0,  y: -23.8,  z: 0.0 },
  { id: 'foyB1',  x: 4.6,   y: -22.2,  z: 0.0 },
  { id: 'foyVip1',x: 6.2,   y: -16.8,  z: 0.0 },
  { id: 'foyVipMid',x: 9.5, y: -17.4, z: 0.0 },
  { id: 'foyVip2',x: 11.65, y: -17.8,  z: 0.0 },
  { id: 'f1Door', x: 11.83, y: -15.85, z: 0.0 },
  { id: 'foyIz1', x: 11.6,  y: -23.2,  z: 0.0 },
  { id: 'foyIz2', x: 19.6,  y: -22.5,  z: 0.0 },
  { id: 'foyC4',  x: 24.6,  y: -20.8,  z: 0.0 },
  { id: 'foyEnd', x: 28.80, y: -17.40, z: 0.0 },
  { id: 'f3Door', x: 28.82, y: -14.66, z: 0.0 },
  { id: 'balF1',  x: 11.5,  y: -10.5,  z: 0.0 },
  { id: 'balAisleS', x: 22.5, y: -9.8, z: 0.0 },
  { id: 'balF3',  x: 28.2,  y: -10.6,  z: 0.0 },
  { id: 'balSW',  x: 9.8,   y: -3.16,  z: 0.0 },
  { id: 'balSM',  x: 22.5,  y: -3.16,  z: 0.0 },
  { id: 'balSE',  x: 36.5,  y: -3.16,  z: 0.0 },
  { id: 'balNW',  x: 9.8,   y: 3.16,   z: 0.0 },
  { id: 'balNM',  x: 22.5,  y: 3.16,   z: 0.0 },
  { id: 'balNE',  x: 36.5,  y: 3.16,   z: 0.0 },
];

export const NAV_EDGES_DEF = [
  ['porte','doorN'],['porte','doorS'],['doorN','lobW'],['doorS','lobW'],
  ['lobW','lobN'],['lobW','lobS'],['lobN','lobGal'],['lobS','lobGal'],
  ['lobGal','lobPin'],['lobPin','stW'],['stW','stS'],['stS','stE'],['stE','stTop'],
  ['stTop','stS1'],['stS1','stS2'],['stS2','stS3'],['stS3','stS4'],
  ['stS4','stS5'],['stS5','stS6'],['stS6','stS7'],['stS7','stS8'],
  ['stS8','stBot'],['stBot','llLand'],
  ['llLand','llCorrW'],['llCorrW','b1DoorW'],['b1DoorW','b1NW'],
  ['b1NW','b1NE'],['b1NW','b1SW'],['b1NE','b1SE'],['b1SW','b1SE'],
  ['lobN','foyIn'],['foyIn','foyB1'],['foyB1','foyVip1'],['foyVip1','foyVipMid'],['foyVipMid','foyVip2'],['foyVip2','f1Door'],
  ['foyB1','foyIz1'],['foyIz1','foyIz2'],['foyIz2','foyC4'],['foyC4','foyEnd'],['foyEnd','f3Door'],
  ['f1Door','balF1'],['f3Door','balF3'],['balF1','balAisleS'],['balAisleS','balF3'],
  ['balF1','balSW'],['balAisleS','balSM'],['balF3','balSE'],
  ['balSW','balSM'],['balSM','balSE'],['balNW','balNM'],['balNM','balNE'],
  ['balSW','balNW'],['balSM','balNM'],['balSE','balNE'],
];

export const WALKER_STOP_SPAWNS = [
  { x: -24.5, y: -33.5, z: 0.0,  yaw: 0.25,  zone: 'exterior', label: '① 外场酒店 · 落客门廊' },
  { x: -14.8, y: -32.0, z: 0.0,  yaw: 0.42,  zone: 'lobby',    label: '② 1F 大堂 · 签到处' },
  { x: 10.6,  y: -23.6, z: 0.0,  yaw: 1.32,  zone: 'foyer',    label: '③ 互动区一 A · 极简LED屏', iz1Scheme: 'a' },
  { x: 10.4,  y: -23.6, z: 0.0,  yaw: 1.26,  zone: 'foyer',    label: '④ 互动区一 B · 热词打卡墙', iz1Scheme: 'b' },
  { x: 17.0,  y: -23.2, z: 0.0,  yaw: 0.65,  zone: 'foyer',    label: '⑤ Beni 坡道体验区' },
  { x: 14.3,  y: -23.2, z: 0.0,  yaw: -1.42, zone: 'foyer',    label: '⑥ 11 座发光立牌阵列' },
  { x: 26.8,  y: -20.4, z: 0.0,  yaw: 0.35,  zone: 'foyer',    label: '⑦ 杂志封面打卡区' },
  { x: 24.5,  y: -3.16, z: 0.0,  yaw: 3.14,  zone: 'ballroom', label: '⑧ 主会场八翼舞台' },
  { x: 24.5,  y: 4.5,   z: 0.0,  yaw: -2.4,  zone: 'ballroom', label: '⑨ 侧墙跑马灯' },
  { x: 10.55, y: -52.8, z: -4.5, yaw: -1.52, zone: 'cocktail', label: '⑩ B1 单入口酒会厅' },
  { x: 22.5,  y: -3.16, z: 0.0,  yaw: 3.14,  zone: 'ballroom', label: '⑪ 主会场中心' },
];
