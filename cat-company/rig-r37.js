// 骨架、姿勢、腳步同動作：所有姿勢都係「盆骨＋胸＋頭＋四隻腳掌位置」，腳用 IK 計，所以點轉都自然
(() => {
const N = window.Neko, { clamp, lerp, sstep } = N, T = THREE, BI = N.BI;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion();
const eul = (p, y, r, q = Q()) => q.setFromEuler(new T.Euler(p, y, r, 'YXZ'));
const D = Math.PI / 180;

// 基本姿勢（標準腳長；短腳貓會自動縮）。角度用度數；p 正 = 向下彎
// P 盆骨位置, Pr/Cr 盆骨同胸 [pitch,yaw,roll], N 頸 [pitch,yaw], H 頭 [pitch,yaw,roll]（相對世界）
// F* 前腳 [x,y,z,腳腕摺度]  H* 後腳 [x,y,z,蹠骨角度]（90=企直，0=成隻腳板貼地）  T 尾 [起點pitch, 每節pitch, 起點yaw, 每節yaw]
// len 身長伸縮（貓嘅脊椎真係可以拉長同縮短） arch 弓背（正）／塌腰（負）
const POSES = {
  stand: { P: [0, 2.20, -1.4], Pr: [5, 0, 0], Cr: [4, 0, 0], N: [-42, 0], H: [2, 0, 0], FL: [.29, 0, 1.03, 0], FR: [-.29, 0, 1.03, 0], HL: [.31, 0, -1.60, 70], HR: [-.31, 0, -1.60, 70], T: [38, -7, 0, 2] },
  sit: { P: [0, .82, -1.0], Pr: [-50, 0, 0], Cr: [-20, 0, 0], N: [-70, 0], H: [2, 0, 0], FL: [.21, 0, 1.05, 0], FR: [-.21, 0, 1.05, 0], HL: [.46, 0, -.26, 3], HR: [-.46, 0, -.26, 3], T: [20, 4, 30, 17], knee: 34, arch: 7 },
  loaf: { P: [0, .67, -1.10], Pr: [-9, 0, 0], Cr: [6, 0, 0], N: [-60, 0], H: [6, 0, 0], FL: [.24, .10, 1.20, 150], FR: [-.24, .10, 1.20, 150], HL: [.54, 0, -.62, 3], HR: [-.54, 0, -.62, 3], T: [30, 2, 38, 20], knee: 26, len: .93, arch: 13 },
  sphinx: { P: [0, .78, -1.3], Pr: [-2, 0, 0], Cr: [-10, 0, 0], N: [-50, 0], H: [2, 0, 0], FL: [.32, 0, 2.52, 0], FR: [-.32, 0, 2.38, 0], HL: [.58, 0, -.72, 3], HR: [-.58, 0, -.72, 3], T: [30, 2, 10, 9], knee: 28, arch: -3 },
  crouch: { P: [0, 1.16, -1.32], Pr: [6, 0, 0], Cr: [0, 0, 0], N: [-12, 0], H: [2, 0, 0], FL: [.34, 0, 1.02, 0], FR: [-.34, 0, .87, 0], HL: [.46, 0, -1.02, 34], HR: [-.46, 0, -1.14, 34], T: [10, 3, 0, 3], knee: 14, len: .96, arch: 5 },
  scared: { P: [0, 1.08, -1.15], Pr: [2, 0, 0], Cr: [6, 0, 0], N: [-20, 0], H: [6, 0, 0], FL: [.32, 0, 1.36, 0], FR: [-.32, 0, 1.26, 0], HL: [.46, 0, -.84, 16], HR: [-.46, 0, -.84, 16], T: [20, 6, 40, 22], knee: 16, len: .93, arch: 12 },
  arch: { P: [0, 2.34, -.98], Pr: [-26, 24, 0], Cr: [30, 16, 0], N: [-52, 0], H: [8, 0, 0], FL: [.24, 0, .60, 0], FR: [-.24, 0, .60, 0], HL: [.28, 0, -.94, 74], HR: [-.28, 0, -.94, 74], T: [-60, -3, 0, 2], arch: 10 },
  camel: { P: [0, 2.26, -.96], Pr: [-26, 0, 0], Cr: [30, 0, 0], N: [6, 0], H: [34, 0, 0], FL: [.24, 0, .62, 0], FR: [-.24, 0, .62, 0], HL: [.28, 0, -.88, 78], HR: [-.28, 0, -.88, 78], T: [52, 5, 0, 2], arch: 26, len: .98 },
  eat: { P: [0, 1.62, -1.45], Pr: [13, 0, 0], Cr: [15, 0, 0], N: [16, 0], H: [44, 0, 0], FL: [.32, 0, .92, 0], FR: [-.32, 0, .92, 0], HL: [.40, 0, -1.4, 50], HR: [-.40, 0, -1.4, 50], T: [35, 3, 14, 9] },
  bow: { P: [0, 2.12, -1.80], Pr: [46, 0, 0], Cr: [18, 0, 0], N: [-58, 0], H: [-20, 0, 0], FL: [.36, 0, 2.62, 0], FR: [-.36, 0, 2.54, 0], HL: [.36, 0, -1.74, 80], HR: [-.36, 0, -1.74, 80], T: [-46, -9, 0, 0], arch: -30, len: 1.10 },
  leanF: { P: [0, 1.92, -.55], Pr: [-14, 0, 0], Cr: [-20, 0, 0], N: [-40, 0], H: [-18, 0, 0], FL: [.29, 0, 1.75, 0], FR: [-.29, 0, 1.75, 0], HL: [.33, 0, -1.85, 40], HR: [-.33, 0, -2.75, 14], T: [16, -4, 0, 0], arch: -20, len: 1.12 },
  side: { P: [0, .50, -1.2], Pr: [0, -14, 82], Cr: [0, 16, 74], N: [-14, 6], H: [0, 14, 70], FL: [1.25, .34, 1.15, 30], FR: [1.35, .06, .55, 30], HL: [1.35, .30, -1.0, 30], HR: [1.35, .06, -1.55, 30], T: [30, 0, 34, 7], lie: 1 },
  curl: { P: [-.10, .64, -.75], Pr: [0, 62, 34], Cr: [4, -78, -30], N: [16, -60], H: [30, -196, -10], FL: [-.35, .06, .25, 60], FR: [-.75, .06, .30, 60], HL: [-.30, .06, -.20, 8], HR: [-.55, .10, -.30, 8], T: [46, 2, 24, 25], lie: 1, knee: 20 },
  belly: { P: [0, .56, -1.1], Pr: [0, -10, 168], Cr: [0, 12, 160], N: [-6, 14], H: [-6, 34, 128], FL: [-.46, 1.55, .98, 70], FR: [.18, 1.42, 1.06, 70], HL: [-.62, 1.22, -1.38, 40], HR: [.44, 1.30, -1.25, 40], T: [30, 0, 20, 8], lie: 1 },
  // 坐直討食（似狐獴咁）：坐喺後腳上面，上身挺直
  beg: { P: [0, .98, -.92], Pr: [-66, 0, 0], Cr: [-74, 0, 0], N: [-20, 0], H: [-24, 0, 0], FL: [.22, 3.05, .75, 40], FR: [-.22, 2.90, .75, 40], HL: [.46, 0, -.16, 6], HR: [-.46, 0, -.20, 6], T: [24, -2, 14, 10], knee: 28, arch: 6 },
  // 冇嘢扶：重心要喺後腳上面，身近乎直，膝頭微屈
  rear: { P: [0, 2.30, -.86], Pr: [-70, 0, 0], Cr: [-76, 0, 0], N: [-14, 0], H: [-28, 0, 0], FL: [.26, 5.0, 1.45, 6], FR: [-.26, 4.7, 1.45, 6], HL: [.36, 0, -.38, 56], HR: [-.36, 0, -.50, 58], T: [46, -3, 0, 6], len: 1.05, arch: -4 },
  // 舉高兩手向上伸：後腿幾乎伸直
  reach: { P: [0, 2.58, -.78], Pr: [-80, 0, 0], Cr: [-82, 0, 0], N: [-8, 0], H: [-32, 0, 0], FL: [.24, 5.9, 1.10, 5], FR: [-.24, 5.6, 1.10, 5], HL: [.30, 0, -.50, 76], HR: [-.30, 0, -.62, 78], T: [54, -4, 0, 5], len: 1.10, arch: -8 },
  // 扶住貓柱
  prop: { P: [0, 2.42, -.80], Pr: [-60, 0, 0], Cr: [-62, 0, 0], N: [-22, 0], H: [-24, 0, 0], FL: [.26, 5.0, 1.75, 6], FR: [-.26, 4.7, 1.75, 6], HL: [.30, 0, -.98, 74], HR: [-.30, 0, -1.14, 78], T: [50, -3, 0, 6], len: 1.04, arch: -6 },
  // 企高：踮起腳尖，後腿完全伸直
  tall: { P: [0, 2.60, -.70], Pr: [-68, 0, 0], Cr: [-70, 0, 0], N: [-16, 0], H: [-34, 0, 0], FL: [.22, 6.5, 1.35, 4], FR: [-.22, 6.15, 1.35, 4], HL: [.27, 0, -.92, 86], HR: [-.27, 0, -1.06, 88], T: [58, -4, 0, 5], len: 1.10, arch: -8 },
  leap: { P: [0, 2.0, -1.5], Pr: [-12, 0, 0], Cr: [-8, 0, 0], N: [-24, 0], H: [2, 0, 0], FL: [.20, 1.78, 3.72, 2], FR: [-.20, 1.55, 3.52, 2], HL: [.24, .95, -3.62, 150], HR: [-.24, .85, -3.52, 148], T: [16, -2, 0, 2], len: 1.15, arch: -14 },
  land: { P: [0, 2.72, -1.15], Pr: [23, 0, 0], Cr: [20, 0, 0], N: [-60, 0], H: [2, 0, 0], FL: [.24, 0, 2.05, 0], FR: [-.24, 0, 1.82, 0], HL: [.32, .95, -.35, 40], HR: [-.32, .95, -.45, 40], T: [-18, -4, 0, 2], arch: 16, len: 1.0 },
  sidesit: { P: [0, .66, -1.1], Pr: [-26, 0, 20], Cr: [-28, 0, 6], N: [-48, 0], H: [2, 0, 0], FL: [.24, 0, 1.05, 0], FR: [-.24, 0, 1.05, 0], HL: [.72, 0, -.35, 3], HR: [.32, .06, -.30, 3], T: [18, 2, 30, 14], knee: 30, arch: 6 },
  // 「長條貓」：側瞓，前後腳一齊拉到盡
  longS: { P: [0, .50, -1.35], Pr: [0, 8, 82], Cr: [0, -10, 78], N: [-26, -4], H: [-18, 0, 72], FL: [.66, .46, 3.80, 4], FR: [.44, .08, 3.50, 4], HL: [.50, .40, -4.10, 160], HR: [.40, .08, -3.90, 160], T: [20, 0, 4, 2], len: 1.16, arch: -14, lie: 1 },
  // 反肚攤盡：雙手舉過頭
  longB: { P: [0, .56, -1.2], Pr: [0, 10, 172], Cr: [0, -12, 172], N: [-24, -4], H: [-20, 10, 160], FL: [-.74, .35, 3.10, 4], FR: [.66, .45, 3.30, 4], HL: [-.50, .50, -3.80, 158], HR: [.44, .60, -3.65, 156], T: [24, 0, 8, 4], len: 1.12, arch: -10, lie: 1 },
  // 青蛙趴：後腿向後踢直，成個肚貼地
  sploot: { P: [0, .60, -1.35], Pr: [2, 0, 0], Cr: [-4, 0, 0], N: [-42, 0], H: [4, 0, 0], FL: [.42, 0, 2.60, 0], FR: [-.46, 0, 1.75, 0], HL: [.50, .04, -3.95, 176], HR: [-.52, .04, -3.80, 176], T: [8, 0, 6, 4], knee: 0, len: 1.08, arch: -8 },
  // 俾人抱起：長長一條垂低
  held: { P: [0, 1.95, -.30], Pr: [-84, 0, 0], Cr: [-61, 0, 0], N: [-29, 0], H: [2, 0, 0], FL: [.74, 3.72, 1.42, 26], FR: [-.74, 3.72, 1.42, 26], HL: [.30, .32, .02, 62], HR: [-.32, .22, -.06, 62], T: [62, -9, 0, 3], len: 1.12, arch: 5 },
  // 縮到最細，貼住地
  cower: { P: [0, .84, -1.08], Pr: [2, 0, 0], Cr: [8, 0, 0], N: [2, 0], H: [6, 0, 0], FL: [.30, 0, 1.78, 0], FR: [-.30, 0, 1.62, 0], HL: [.50, 0, -.66, 8], HR: [-.50, 0, -.70, 8], T: [22, 5, 60, 28], knee: 24, len: .90, arch: 15 },
  // 伸長條頸聞可疑嘢：後腳留喺原地
  probe: { P: [0, 1.58, -1.80], Pr: [5, 0, 0], Cr: [2, 0, 0], N: [6, 0], H: [8, 0, 0], FL: [.32, 0, 1.55, 0], FR: [-.32, 0, 1.15, 0], HL: [.38, 0, -1.85, 52], HR: [-.38, 0, -2.10, 56], T: [6, 3, 0, 4], len: 1.15, arch: -4 },
  // 嘔毛球
  retch: { P: [0, 1.22, -1.22], Pr: [-3, 0, 0], Cr: [12, 0, 0], N: [22, 0], H: [18, 0, 0], FL: [.36, 0, 1.22, 0], FR: [-.36, 0, 1.14, 0], HL: [.46, 0, -.92, 34], HR: [-.46, 0, -1.0, 34], T: [16, 3, 0, 4], knee: 16, arch: 16, len: .97 },
  // 釋迦坐：好似人咁攤住個肚坐，後腿伸向前
  buddha: { P: [0, .60, -.88], Pr: [-62, 0, 0], Cr: [-66, 0, 0], N: [-26, 0], H: [6, 0, 0], FL: [.24, 1.02, .52, 62], FR: [-.22, .94, .58, 62], HL: [.60, .12, .86, 34], HR: [-.60, .12, .78, 34], T: [16, 2, 26, 9], knee: 30, arch: 7, len: .97 },
  // 下巴擱住雙手
  chin: { P: [0, .72, -1.3], Pr: [-1, 0, 5], Cr: [2, 0, 2], N: [26, 0], H: [6, 0, 0], FL: [.17, .02, 2.30, 0], FR: [-.21, .02, 2.18, 0], HL: [.62, 0, -.74, 3], HR: [-.56, 0, -.66, 3], T: [28, 2, 24, 12], knee: 30, arch: 3 },
  // 隨性坐：一隻後腳伸出嚟
  slouch: { P: [.02, .70, -1.0], Pr: [-42, 3, 11], Cr: [-20, 0, 2], N: [-64, 0], H: [2, 0, 0], FL: [.25, 0, 1.06, 0], FR: [-.19, 0, 1.0, 0], HL: [.92, .06, .30, 26], HR: [-.42, 0, -.30, 3], T: [20, 3, -26, -13], knee: 34, arch: 9 },
  // 抓地氈：前低後高、雙手輪流拉
  claw: { P: [0, 1.98, -1.60], Pr: [36, 0, 0], Cr: [14, 0, 0], N: [-40, 0], H: [6, 0, 0], FL: [.32, 0, 2.35, 0], FR: [-.32, 0, 2.0, 0], HL: [.40, 0, -1.60, 72], HR: [-.40, 0, -1.60, 72], T: [-50, -8, 0, 0], arch: -22, len: 1.05 },
  // 櫃底撈嘢：面珠貼地、膊頭壓低、一隻手伸到盡、屁股翹高
  fish: { P: [.05, 1.92, -1.62], Pr: [40, -6, 4], Cr: [10, 10, 22], N: [4, 6], H: [2, 4, 46], FL: [.34, .02, 3.35, 2], FR: [-.52, 0, 1.62, 0], HL: [.38, 0, -1.70, 74], HR: [-.38, 0, -1.40, 70], T: [-24, -6, 0, 3], arch: -20, len: 1.08 },
  // 煞車：後腳撐前、前腳頂住
  brake: { P: [0, 1.42, -1.16], Pr: [-17, 0, 0], Cr: [-4, 0, 0], N: [-34, 0], H: [6, 0, 0], FL: [.36, 0, 1.92, 0], FR: [-.36, 0, 1.66, 0], HL: [.42, 0, -.42, 40], HR: [-.42, 0, -.66, 40], T: [-8, -6, 0, 3], knee: 14, arch: 8 },
  // 邀玩：前低後高、前掌張開，隨時彈起
  playB: { P: [0, 2.02, -1.55], Pr: [28, 0, 0], Cr: [8, 0, 0], N: [-46, 0], H: [-6, 0, 0], FL: [.48, 0, 1.86, 0], FR: [-.48, 0, 1.74, 0], HL: [.38, 0, -1.58, 72], HR: [-.38, 0, -1.58, 72], T: [-34, -8, 0, 3], arch: -14, len: 1.02 },
  // 麻花：下身側瞓、上身反肚
  pretzel: { P: [0, .50, -1.2], Pr: [0, -12, 74], Cr: [0, 18, 156], N: [-8, 10], H: [-10, 30, 118], FL: [-.30, 1.35, 1.30, 60], FR: [.40, 1.05, 1.45, 60], HL: [1.25, .34, -1.15, 40], HR: [1.30, .06, -1.70, 40], T: [30, 0, 30, 7], lie: 1 },
  // 趴低擰側個頭，用大牙咬
  gnaw: { P: [0, .74, -1.3], Pr: [-2, 0, 4], Cr: [4, 0, 6], N: [18, 6], H: [46, 14, 34], FL: [.20, .08, 2.02, 10], FR: [-.20, .08, 1.94, 10], HL: [.60, 0, -.74, 3], HR: [-.56, 0, -.70, 3], T: [30, 2, 16, 10], knee: 28, arch: 4 },
  // 中間動作：坐低、趴低、起身、起跳、落地，真貓唔會直線由一個姿勢變去另一個
  lean: { P: [0, 1.42, -.80], Pr: [-24, 0, 0], Cr: [6, 0, 0], N: [-40, 0], H: [6, 0, 0], FL: [.25, 0, 1.12, 0], FR: [-.25, 0, 1.05, 0], HL: [.38, 0, -.70, 40], HR: [-.38, 0, -.74, 40], T: [34, 0, 6, 5], knee: 16, arch: 10 },
  presit: { P: [0, 1.62, -1.24], Pr: [-24, 0, 0], Cr: [6, 0, 0], N: [-40, 0], H: [8, 0, 0], FL: [.26, 0, 1.05, 0], FR: [-.26, 0, 1.0, 0], HL: [.38, 0, -.78, 42], HR: [-.38, 0, -.86, 42], T: [40, -1, 6, 4], knee: 16, arch: 13 },
  lower: { P: [0, 1.72, -1.38], Pr: [17, 0, 0], Cr: [9, 0, 0], N: [-30, 0], H: [8, 0, 0], FL: [.32, 0, 1.86, 0], FR: [-.32, 0, 1.70, 0], HL: [.37, 0, -1.30, 58], HR: [-.37, 0, -1.36, 58], T: [38, -4, 0, 3], arch: -4, len: 1.02 },
  riseF: { P: [0, .92, -1.12], Pr: [-28, 0, 0], Cr: [-24, 0, 0], N: [-54, 0], H: [2, 0, 0], FL: [.27, 0, 1.30, 0], FR: [-.27, 0, 1.22, 0], HL: [.48, 0, -.60, 12], HR: [-.48, 0, -.66, 12], T: [26, 2, 12, 8], knee: 26, arch: 5 },
  riseB: { P: [0, 1.78, -1.50], Pr: [19, 0, 0], Cr: [6, 0, 0], N: [-44, 0], H: [0, 0, 0], FL: [.32, 0, 1.98, 0], FR: [-.32, 0, 1.88, 0], HL: [.36, 0, -1.36, 58], HR: [-.36, 0, -1.42, 58], T: [20, -5, 0, 2], arch: -10, len: 1.03 },
  slide: { P: [0, .80, -1.08], Pr: [-24, 0, 0], Cr: [-14, 0, 0], N: [-54, 0], H: [4, 0, 0], FL: [.28, 0, 1.75, 0], FR: [-.28, 0, 1.55, 0], HL: [.52, 0, -.45, 3], HR: [-.52, 0, -.45, 3], T: [26, 2, 20, 12], knee: 30 },
  launch: { P: [0, 2.32, -.72], Pr: [-36, 0, 0], Cr: [-28, 0, 0], N: [-24, 0], H: [0, 0, 0], FL: [.24, 2.0, 2.05, 60], FR: [-.24, 1.85, 1.9, 64], HL: [.30, 0, -1.72, 104], HR: [-.30, 0, -1.78, 104], T: [36, -4, 0, 2], len: 1.10, arch: -10 },
  // 前腳探落高位邊緣；放手之後前低後高咁滑落
  reachdown: { P: [0, 1.62, -.95], Pr: [22, 0, 0], Cr: [26, 0, 0], N: [-40, 0], H: [10, 0, 0], FL: [.26, 0, 1.4, 0], FR: [-.26, 0, 1.4, 0], HL: [.34, 0, -1.0, 34], HR: [-.34, 0, -1.25, 34], T: [-30, -3, 0, 2], knee: 14, len: 1.08 },
  drop: { P: [0, 2.35, -1.25], Pr: [30, 0, 0], Cr: [22, 0, 0], N: [-52, 0], H: [6, 0, 0], FL: [.24, -.15, 2.35, 4], FR: [-.24, .10, 2.25, 4], HL: [.28, 1.05, -2.5, 120], HR: [-.28, 1.2, -2.35, 118], T: [-8, -3, 0, 2], len: 1.12, arch: -6 },
  // 潛行停喺半步
  stalkHold: { P: [0, 1.22, -1.34], Pr: [2, 0, 0], Cr: [8, 0, 0], N: [4, 0], H: [2, 0, 0], FL: [.14, 0, 1.55, 0], FR: [-.16, 0, .85, 0], HL: [.24, 0, -.95, 40], HR: [-.28, 0, -2.55, 58], T: [30, -2, 0, 3], len: 1.06, arch: 2 },
  absorb: { P: [0, 1.55, -.86], Pr: [16, 0, 0], Cr: [0, 0, 0], N: [-34, 0], H: [8, 0, 0], FL: [.32, 0, 1.22, 0], FR: [-.32, 0, 1.10, 0], HL: [.40, 0, -.80, 40], HR: [-.40, 0, -.88, 40], T: [10, -3, 0, 2], knee: 12, arch: 14, len: .95 },
  scratchE: { P: [-.06, .68, -.85], Pr: [-72, 8, -8], Cr: [-20, 34, -14], N: [14, 30], H: [30, 30, -50], FL: [.34, 0, .85, 0], FR: [-.28, 0, .95, 0], HL: [.80, 1.4, .6, -50], HR: [-.56, 0, .10, 3], T: [22, 2, -24, -10], knee: 30, arch: 18, len: .92 },
  // 拉大提琴：坐低、一隻後腳舉高，彎低頭舔
  cello: { P: [-.12, .60, -.85], Pr: [-66, 4, -8], Cr: [-32, 30, -10], N: [8, 36], H: [70, 80, -12], FL: [.36, 0, .95, 0], FR: [-.34, 0, .95, 0], HL: [1.15, 3.1, .25, -88], HR: [-.62, 0, .75, 0], T: [24, 2, -20, -8], knee: 24, arch: 20, len: .95 },
};
{ const mir = p => { const y = v => [-v[0], ...v.slice(1)], q = v => [v[0], -v[1], -v[2]]; return Object.assign({}, p, { P: y(p.P), Pr: q(p.Pr), Cr: q(p.Cr), N: [p.N[0], -p.N[1]], H: q(p.H), FL: y(p.FR), FR: y(p.FL), HL: y(p.HR), HR: y(p.HL), T: [p.T[0], p.T[1], -p.T[2], -p.T[3]] }); }; for (const k of ['stalkHold']) POSES[k + 'L'] = mir(POSES[k]); }   // 左右調轉嗰個版本
N.POSES = POSES;
const flat = p => { const o = []; for (const k of ['P', 'Pr', 'Cr', 'N', 'H', 'FL', 'FR', 'HL', 'HR', 'T']) o.push(...p[k]); o.push(p.knee || 0, p.lie || 0, p.len || 1, p.arch || 0); return o; };
const IDX = { P: 0, Pr: 3, Cr: 6, N: 9, H: 11, FL: 14, FR: 18, HL: 22, HR: 26, T: 30, knee: 34, lie: 35, len: 36, arch: 37 };
N.IDX = IDX; for (const k in POSES) POSES[k].f = flat(POSES[k]);

// ---------- 動作次序 ----------
// 每個部位有自己嘅 [延遲秒, 速度倍數]；K = 後腳，F = 前腳
const GR = []; for (let i = 0; i < 38; i++) GR.push(i === 1 ? 'Y' : i < 3 ? 'P' : i < 6 ? 'Pr' : i < 9 ? 'Cr' : i < 11 ? 'N' : i < 14 ? 'H' : i < 22 ? 'F' : i < 30 ? 'K' : i < 34 ? 'T' : i === 35 ? 'Pr' : i === 34 ? 'K' : 'Y');
const ZE = { P: .85, Y: .74, Pr: .80, Cr: .78, N: .82, H: .90, F: 1, K: 1, T: .72 };
const FLOW = {
  sit:  { Y: [.02, 1], P: [0, 1], Pr: [0, 1.1], Cr: [.13, .85], N: [.17, .8], H: [.20, .85], F: [.04, 1], K: [0, 1.1], T: [.34, .42] },
  low:  { Cr: [0, 1.15], F: [0, 1.15], N: [.07, .85], H: [.12, .8], Y: [.10, 1], P: [.08, 1], Pr: [.14, .9], K: [.12, 1], T: [.36, .42] },
  lie:  { Pr: [0, 1.05], Y: [.03, 1.05], P: [.03, 1], K: [.08, .8], Cr: [.14, .85], F: [.18, .75], N: [.24, .72], H: [.30, .68], T: [.42, .40] },
  up:   { H: [0, 1.15], N: [0, 1.1], Cr: [.04, 1.1], F: [.04, 1.1], P: [.10, 1], Y: [.12, 1], Pr: [.13, .95], K: [.10, 1.05], T: [.22, .55] },
  any:  { H: [0, 1.05], N: [.02, 1], Cr: [.03, 1], Y: [.05, 1], P: [.04, 1], Pr: [.07, .95], F: [.02, 1.05], K: [.04, 1.05], T: [.16, .6] },
};
const cls = n => ['sit', 'sidesit', 'cello', 'scratchE', 'beg', 'buddha', 'slouch'].includes(n) ? 'sit' : ['loaf', 'sphinx', 'sploot', 'gnaw', 'chin'].includes(n) ? 'low' : ['side', 'curl', 'belly', 'longS', 'longB', 'pretzel'].includes(n) ? 'lie' : 'up';
// 臨界／輕微彈性彈簧嘅精確解，幾大步都唔會爆
const spr = (s, i, tg, w, z, dt) => { const y = s.x[i] - tg, v = s.v[i]; if (z >= .995) { const e = Math.exp(-w * dt), j = v + w * y; s.x[i] = tg + (y + j * dt) * e; s.v[i] = (v - w * j * dt) * e; } else { const wd = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * dt), c = Math.cos(wd * dt), n = Math.sin(wd * dt), b = (v + z * w * y) / wd; s.x[i] = tg + e * (y * c + b * n); s.v[i] = e * (-z * w * (y * c + b * n) + wd * (b * c - y * n)); } if (!isFinite(s.x[i])) { s.x[i] = tg; s.v[i] = 0; } return s.x[i]; };
const S1 = (x = 0) => ({ x: [x], v: [0] }), sp = (s, tg, w, z, dt) => spr(s, 0, tg, w, z, dt);
const drift = (t, k) => Math.sin(t * .53 + k * 1.7) * .55 + Math.sin(t * .917 + k * 2.9) * .3 + Math.sin(t * 1.71 + k * .8) * .15;
const wrapA = a => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
const smoother = q => q * q * q * (q * (q * 6 - 15) + 10);
// ---------- 節奏 ----------
// 真貓唔會用同一個速度做所有嘢：坐低係「跌」落去，趴低係「沉」落去，伸懶腰係慢慢拉
const CV = {
  io: smoother,                                                                                             // 慢起、中間快、慢收
  plop: u => u < .68 ? Math.pow(u / .68, 2.2) : 1 + .055 * Math.sin((u - .68) / .32 * Math.PI),             // 靠體重跌落去，到底壓一壓再彈返
  melt: u => .80 * smoother(Math.min(1, u / .52)) + .20 * smoother(u),                                      // 大部分好快到位，最後一截慢慢沉
  snap: u => 1 - Math.pow(1 - u, 2.8),                                                                      // 爆發
  hes: u => u < .32 ? .24 * smoother(u / .32) : u < .55 ? .24 + .03 * (u - .32) / .23 : .27 + .73 * smoother((u - .55) / .45),   // 郁少少、諗一諗、先至真係做
  in: u => Math.pow(u, 1.7), lin: u => u, out: u => 1 - Math.pow(1 - u, 2.1),
};
const TEMPO = {
  sit: { d: 1.05, Y: 'plop', P: 'plop', Pr: 'plop', Cr: 'io', N: 'io', H: 'io' },
  low: { d: 1.30, Y: 'melt', P: 'melt', Pr: 'melt', Cr: 'melt', N: 'melt', H: 'melt' },
  lie: { d: 1.45, Y: 'plop', P: 'io', Pr: 'plop', Cr: 'plop', N: 'melt', H: 'melt', F: 'melt', K: 'melt' },
  up:  { d: 1.0, Y: 'io', P: 'io', Pr: 'io', Cr: 'io', N: 'out', H: 'out' },
};
const PTEMPO = { side: .68, belly: .78, bow: 1.7, camel: 1.65, leanF: 1.7, tall: 1.35, curl: 1.8, crouch: .85, longS: 1.9, longB: 1.9, sploot: 1.5, arch: .5, held: .8, cower: .45, probe: 1.1, eat: 1.0, fish: 1.2, pretzel: .9, brake: .6, playB: .7, stand: .95, cello: 1.3 };

N.Rig = class {
  constructor(cat) {
    this.cat = cat; this.pos = V(); this.yaw = 0; this.floor = 0;
    const n = POSES.stand.f.length; this.st = { x: POSES.stand.f.slice(), v: Array(n).fill(0) }; this.add = Array(n).fill(0); this.ad = { x: Array(n).fill(0), v: Array(n).fill(0) };
    this.tg = POSES.stand.f.slice(); this.next = this.tg.slice(); this.dl = Array(n).fill(0); this.rm = Array(n).fill(1); this.fr = this.tg.slice(); this.du = Array(n).fill(0); this.el = Array(n).fill(0); this.cu = Array(n).fill(null); this.fx = Array(n).fill(0); this.tempo = 1; this.hT = { fy: 0, fp: 0, ty: 0, tp: 0, t: 9, d: .3 }; this.splay = { FL: 0, FR: 0 }; this.spl = { FL: S1(), FR: S1() }; this.meltC = S1(); this.accC = S1(); this.prevSp = 0; this.vary = Array(n).fill(0);
    this.poseName = 'stand'; this.stage = 'stand'; this.rate = 5; this.path = []; this.hold = 0;
    this.look = null; this.lookW = 0; this.hY = S1(); this.hP = S1(); this.gx = 0; this.gy = 0;
    this.speed = 0; this.phase = 0; this.gait = 0; this.breath = 0; this.breathRate = 1; this.breathAmp = 1;
    this.tail = { swish: .15, rate: 1.2, tip: 0, up: 0 }; this.tailA = { p: { x: Array(8).fill(0), v: Array(8).fill(0) }, y: { x: Array(8).fill(0), v: Array(8).fill(0) } }; this.tailSide = 1;
    this.ear = { fwd: 0, side: 0, back: 0, L: 0, R: 0 }; this.earC = { x: [0, 0, 0, 0, 0], v: [0, 0, 0, 0, 0] };
    this.feet = {}; for (const k of ['FL', 'FR', 'HL', 'HR']) this.feet[k] = { w: V(), from: V(), st: null, s: { x: [0, 0, 0], v: [0, 0, 0] }, pt: S1(), ow: S1(), op: V(), oq: 0, pole: null };
    this.time = 0; this.wiggle = 0; this.wigC = S1(); this.knead = 0; this.kneadC = S1(); this.turn = 0; this.feetInit = false; this.shakeW = 0; this.shakeC = S1();
    this.bend = S1(); this.twist = S1(); this.lean = S1(); this.tiltC = S1(); this.ws = S1(); this.wsT = 4; this.wsG = 0; this.upC = S1(); this.lastYaw = 0; this.yr = 0; this.headY = S1(2.7); this.bel = { x: [0, 0, 0], v: [0, 0, 0], on: false }; this.stalk = S1(); this.air = false; this.airU = 0; this.moving = false;
  }
  get cur() { return this.st.x; }
  setMesh(M) { this.hdP = null;
    this.M = M; const J = this.J = M.J, B = this.B = M.B; this.feetInit = false; this.bel.on = false;
    const m = (o, q) => new T.Matrix4().compose(V(...o), q, V(1, 1, 1)); this.inv = [];
    const I = Q(), rest = {}; const v = k => V(...J[k]);
    this.len = {};
    for (const s of ['L', 'R']) {
      const sh = v('hum' + s), el = v('rad' + s), wr = v('paw' + s), ba = v('ball' + s), hp = v('fem' + s), kn = v('tib' + s), hk = v('met' + s), to = v('toe' + s);
      this.len['F' + s] = [sh.distanceTo(el), el.distanceTo(wr)]; this.len['H' + s] = [hp.distanceTo(kn), kn.distanceTo(hk), hk.distanceTo(to)];
      this['wr' + s] = wr.clone().sub(ba); this['sh' + s] = sh.clone().sub(v('chest')); this['hp' + s] = hp.clone().sub(v('pelvis'));
      const X = V(1, 0, 0);
      rest['hum' + s] = this.limbQ(sh, el, X); rest['rad' + s] = this.limbQ(el, wr, X); rest['fem' + s] = this.limbQ(hp, kn, X); rest['tib' + s] = this.limbQ(kn, hk, X); rest['met' + s] = this.limbQ(hk, to, X);
    }
    J.ftoeL = J.ballL; J.ftoeR = J.ballR;
    N.BONES.forEach((b, i) => { this.inv[i] = m(J[b], rest[b] || I).invert(); });
    this.spineL = J.chest[2] - J.pelvis[2]; this.neckO = v('neck').sub(v('chest')); this.neckL = v('head').distanceTo(v('neck')); this.neckDir = v('head').sub(v('neck')).normalize();
    this.tailO = v('t0').sub(v('pelvis')); this.spDrop = Math.atan2(J.pelvis[1] - J.chest[1], this.spineL);
    this.jawO = V(...J.jaw).sub(v('head')); this.earO = { L: V(...J.earL).sub(v('head')), R: V(...J.earR).sub(v('head')) };
    this.legK = J.pelvis[1] / 2.06; this.headO = V(...J.HC).sub(v('head'));
    this.bellyS = .36; this.bellyO = v('belly').sub(v('pelvis').lerp(v('chest'), this.bellyS));
    this.path = []; this.hold = 0; this.stage = this.poseName; this.tg = this.target(this.stage); this.next = this.tg.slice(); this.dl.fill(0); this.du.fill(0); this.fr = this.tg.slice(); this.st.x = this.tg.slice(); this.st.v.fill(0);
  }
  limbQ(a, b, X) { const y = a.clone().sub(b).normalize(), x = X.clone().addScaledVector(y, -X.dot(y)).normalize(), z = x.clone().cross(y); return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); }
  // 兩段 IK：返回關節位置；ymin = 關節唔可以低過呢個高度（手肘唔會插入地）
  ik(a, c, l1, l2, pole, ymin, mem) {
    const d = c.clone().sub(a); let L = d.length(); const mx = (l1 + l2) * .998, mn = Math.abs(l1 - l2) * 1.02 + .02; if (L > mx) { c.copy(a).addScaledVector(d, mx / L); L = mx; d.copy(c).sub(a); } if (L < mn) { L = mn; }
    d.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); let p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 0, -1).addScaledVector(d, d.z); p.normalize();
    if (ymin != null && h > .02) { const need = (ymin - (a.y + d.y * x)) / h, u = V(0, 1, 0).addScaledVector(d, -d.y), ul = u.length(); if (ul > .05 && p.y < need) { u.multiplyScalar(1 / ul); const w = p.clone().addScaledVector(u, -p.dot(u)); if (mem && mem.out && w.dot(mem.out) < 0) w.negate(); const c = clamp(need / u.y, -1, 1); if (w.lengthSq() > 1e-6) p = u.multiplyScalar(c).addScaledVector(w.normalize(), Math.sqrt(1 - c * c)); else p = u; } }
    if (mem && mem.top != null && h > .02) { const mxp = (mem.top - (a.y + d.y * x)) / h, u = V(0, 1, 0).addScaledVector(d, -d.y), ul = u.length(); if (ul > .05 && p.y > mxp) { u.multiplyScalar(1 / ul); const w = p.clone().addScaledVector(u, -p.dot(u)), c = clamp(mxp / u.y, -1, 1); if (mem.out && w.dot(mem.out) < 0) w.negate(); if (w.lengthSq() > 1e-6) p = u.multiplyScalar(c).addScaledVector(w.normalize(), Math.sqrt(1 - c * c)); } }   // 膝頭唔會高過盆骨
    if (mem) { // 關節轉向要時間：沿住條手臂個軸慢慢轉，手肘唔會突然反向；手臂同參考方向差唔多平行時唔信個參考
      const lq = mem.q.clone().invert(); if (mem.p) { const w = mem.p.clone().applyQuaternion(mem.q); if (mem.d) w.applyQuaternion(Q().setFromUnitVectors(mem.d.clone().applyQuaternion(mem.q), d)); w.addScaledVector(d, -w.dot(d)); if (w.lengthSq() > 1e-4) { w.normalize(); const pl = pole.length(), sn = Math.sqrt(Math.max(0, 1 - (pole.dot(d) / pl) ** 2)), an = Math.atan2(w.clone().cross(p).dot(d), clamp(w.dot(p), -1, 1)), lim = mem.dt * (7 + mem.r * .16) * Math.max(.3, sstep(.06, .40, sn)); p = w.applyAxisAngle(d, clamp(an * (1 - Math.exp(-mem.dt * mem.r)), -lim, lim)); } } mem.p = p.clone().applyQuaternion(lq); mem.d = d.clone().applyQuaternion(lq); }
    return a.clone().addScaledVector(d, x).addScaledVector(p, h);
  }
  measure(name) { // 試擺一次姿勢，量度個嘴喺邊
    const K = ['fr', 'du', 'el', 'st', 'poseName', 'stage', 'yaw', 'floor', 'lookW', 'tg', 'next', 'time', 'speed', 'gait', 'moving'], keep = K.map(k => this[k]), pos = this.pos.clone(), ad = this.ad; this.pos.set(0, 0, 0); this.yaw = this.lastYaw = 0; this.floor = 0; this.lookW = 0; this.speed = this.gait = 0; this.moving = false; this.poseName = this.stage = name; this.vary.fill(0);
    const f = this.target(name); this.st = { x: f.slice(), v: f.map(() => 0) }; this.tg = f.slice(); this.next = f.slice(); this.fr = f.slice(); this.du = f.map(() => 0); this.el = f.map(() => 0); this.ad = { x: this.add.slice(), v: this.add.map(() => 0) }; this.feetInit = false; this.update(1e-5); const m = this.mouth();
    K.forEach((k, i) => this[k] = keep[i]); this.ad = ad; this.pos.copy(pos); this.lastYaw = this.yaw; this.feetInit = false; this.bel.on = false; return m;
  }
  mouth() { return V(...this.J.hp(0, -.2, this.J.mz + .06)).applyMatrix4(this.cat.bones[BI.head]); }
  // 頭嘅形狀（同雕刻時一樣嗰堆零件）：手抹面嗰陣用嚟計有冇穿入個頭。x 係身體座標，回傳離面幾遠同向外方向
  headD(x, n) {
    const J = this.J, P = this.hdP || (this.hdP = N.prims(this.B, J).filter(p => p.g === 'D')), q = x.clone().sub(this.headAt).applyQuaternion(this.headI), a = [q.x + J.head[0], q.y + J.head[1], q.z + J.head[2]];
    const f = (X, Y, Z) => { let d = 1e9; for (const p of P) { let e; if (p.t === 0) { const bx = p.b[0] - p.a[0], by = p.b[1] - p.a[1], bz = p.b[2] - p.a[2], px = X - p.a[0], py = Y - p.a[1], pz = Z - p.a[2], h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); e = Math.hypot(px - bx * h, py - by * h, pz - bz * h) - lerp(p.ra, p.rb, h); } else { const px = X - p.c[0], py = Y - p.c[1], pz = Z - p.c[2], ax = px / p.r[0], ay = (p.cs * py + p.sn * pz) / p.r[1], az = (-p.sn * py + p.cs * pz) / p.r[2], k0 = Math.hypot(ax, ay, az), k1 = Math.hypot(ax / p.r[0], ay / p.r[1], az / p.r[2]); e = k1 < 1e-6 ? -Math.min(...p.r) : k0 * (k0 - 1) / k1; } const h = p.k - Math.abs(d - e); d = Math.min(d, e); if (h > 0) d -= h * h / (4 * p.k); } return d; };
    const d = f(...a); if (n && d < .4) { const e = .02; n.set(f(a[0] + e, a[1], a[2]) - f(a[0] - e, a[1], a[2]), f(a[0], a[1] + e, a[2]) - f(a[0], a[1] - e, a[2]), f(a[0], a[1], a[2] + e) - f(a[0], a[1], a[2] - e)).normalize().applyQuaternion(this.headQ); } return d;
  }
  // 將一點沿住由頭中心向外嘅方向推到塊面外面
  headOut(p, pad) { const c = V(0, .13, 0), q = p.clone().add(c), o = this.lastHC, d = q.clone().sub(o), l = d.length() || 1; if (!this.headAt || l > 1.3 * this.J.hs) return p; d.multiplyScalar(1 / l); let e = pad - this.headD(q), t = l; for (let i = 0; i < 8 && e > .003; i++) { t += e; q.copy(o).addScaledVector(d, t); e = pad - this.headD(q); } return p.copy(q.sub(c)); }
  headPt(x, y, z) { const h = this.J.hs; return this.lastHC.clone().add(V(x * h, y * h, z * h).applyQuaternion(this.headQ)); }
  // ---------- 轉姿勢：經過中間動作，各部位有先有後 ----------
  route(a, b, rate) {
    if (a === b || rate >= 8) return []; const A = cls(a), C = cls(b), h = 5 / rate, r = Math.random();
    if (A === 'lie' && C === 'up') return a === 'curl' ? [['sidesit', .42 * h], ['riseF', .26 * h], ['lean', .16 * h]] : [['sphinx', .42 * h], [r < .5 ? 'riseF' : 'riseB', .28 * h]];
    if (A === 'lie' && C === 'sit') return a === 'curl' ? [] : [['sphinx', .4 * h], ['riseF', .22 * h]];
    if (A === 'lie' && C === 'low') return a === 'curl' && b !== 'sidesit' ? [['sidesit', .35 * h]] : [];
    if (A === 'low' && C === 'up') return r < .5 ? [['riseF', .28 * h], ['lean', .15 * h]] : [['riseB', .34 * h]];
    if (A === 'low' && C === 'sit') return [['riseF', .24 * h]];
    if (A === 'low' && b === 'curl') return [['sidesit', .34 * h]];
    if (A === 'sit' && C === 'up') return /rear|reach|tall/.test(b) ? (a === 'beg' ? [] : [['beg', .16 * h]]) : [['lean', .21 * h]];
    if (A === 'sit' && C === 'low') return [['slide', .28 * h]];
    if (A === 'sit' && C === 'lie' && a !== 'sidesit') return b === 'curl' ? [['sidesit', .32 * h]] : [['slide', .26 * h], ['sphinx', .26 * h]];
    if (A === 'up' && C === 'sit') return a === 'crouch' || a === 'scared' ? [] : [['presit', .23 * h]];
    if (A === 'up' && C === 'low') return a === 'crouch' || a === 'scared' ? [] : [['lower', .27 * h]];
    if (A === 'up' && C === 'lie') return [['lower', .24 * h], [b === 'curl' ? 'sidesit' : 'sphinx', .34 * h]];
    return [];
  }
  setPose(name, rate) { if (rate) this.rate = rate < 8 ? rate * lerp(1, this.tempo, .55) : rate; if (this.poseName === name) return this.eta(); const from = this.path.length || this.hold > 0 ? this.stage : this.poseName; this.poseName = name; this.path = this.route(from, name, this.rate); this.nodes = this.path.length; this.path.push([name, 0]); this.step(); return this.eta(); }
  durOf(n) { const d = 3.1 / this.rate * TEMPO[cls(n)].d * (PTEMPO[n] || 1); return d > 1.5 ? 1.5 + (d - 1.5) * .35 : d; }
  eta() { return Math.max(0, this.hold) + this.path.reduce((s, p) => s + p[1], 0) + (this.rate < 8 ? this.durOf(this.poseName) * .8 : 1.7 / this.rate); }
  step() { const [n, h] = this.path.shift(); const from = this.stage, C = cls(n), A = cls(from); this.stage = n; this.hold = h; const last = !this.path.length;
    // 每次都有少少唔同：冇兩次坐低係一模一樣
    const rn = a => (Math.random() * 2 - 1) * a, vy = this.vary; vy.fill(0); if (last && this.rate < 8) { vy[0] = rn(.04); vy[4] = rn(3); vy[5] = rn(2.5); vy[7] = rn(4); vy[8] = rn(2); vy[13] = rn(3); for (const i of [14, 18, 22, 26]) vy[i] = rn(.035); for (const i of [16, 20]) vy[i] = rn(.09); for (const i of [24, 28]) vy[i] = rn(.06); vy[32] = rn(8); vy[33] = rn(2.5); if (C !== 'lie' && Math.random() < .4) this.tailSide = Math.random() < .5 ? -1 : 1; }
    this.next = this.target(n); const fl = FLOW[C === A && A !== 'up' ? 'any' : C === 'up' ? (A === 'up' ? 'any' : 'up') : C], q = clamp(5 / this.rate, .22, 1.5); const slow = this.rate < 8, tm = TEMPO[C], first = this.path.length === this.nodes, D0 = last ? this.durOf(n) : h * 1.4;
    for (let i = 0; i < this.next.length; i++) { const G = GR[i], g = fl[G]; this.dl[i] = g[0] * q * (slow && last ? 1.25 : 1); this.rm[i] = g[1]; this.fr[i] = this.tg[i]; this.el[i] = 0; this.cu[i] = !last ? (first ? 'in' : 'lin') : this.nodes ? (tm[G] === 'plop' ? 'plop' : tm[G] === 'melt' ? 'melt' : 'out') : tm[G] || 'io'; this.du[i] = slow && G !== 'T' ? D0 / g[1] : 0; }
    if (slow && this.curve && last) for (let i = 0; i < 14; i++) this.cu[i] = this.curve;
    // 踏喺地下嘅腳掌：直接一步踏去新位，唔會慢慢拖
    for (const [y0, o] of [[15, 14], [19, 18], [23, 22], [27, 26]]) if (this.next[y0] < .06 && this.tg[y0] < .06) for (let j = 0; j < 4; j++) this.du[o + j] = 0; }
  // 目標姿勢（按腳長調整）
  target(name) {
    const f = POSES[name].f.slice(), k = this.legK, B = this.B, low = f[1] < 1.2;
    if (low) { f[1] = f[1] * lerp(1, B.girth, name === 'loaf' ? 1.15 : .8) + .02 * (B.bone - 1); if (['sit', 'sidesit', 'riseF', 'slide'].includes(name)) { const base = -(f[3] + f[6]) / 2, need = Math.asin(clamp((this.J.chest[1] - f[1]) / this.spineL, .12, .62)) / D, q = clamp(need / base, .25, 1.08); if (q < 1 || name === 'sit' || name === 'sidesit') { f[9] += f[6] * (1 - q) * 1.1; f[3] *= q; f[6] *= q; } } }
    else { f[1] *= k; if (name === 'bow' || name === 'land') { const q = clamp((f[1] - .92 * lerp(1, B.girth, .6)) / (POSES[name].f[1] - .92), .12, 1); f[3] *= q; f[6] *= lerp(q, 1, .3); f[IDX.arch] *= lerp(q, 1, .35); } }   // 短腳貓前低後高嘅幅度細啲，個胸先唔會插落地
    for (const i of [15, 19, 23, 27]) f[i] *= lerp(1, k, .8);
    { const dz = this.spineL * f[IDX.len] - 2.18; f[16] += dz; f[20] += dz; }
    if (!f[IDX.lie]) { const w = lerp(1, B.girth * B.bone, .35); for (const i of [14, 18, 22, 26]) f[i] *= w; }
    return f.map((v, i) => v + (this.vary[i] || 0));
  }
  update(dt) {
    this.time += dt; const t = this.time, J = this.J, B = this.B;
    // ---- 姿勢 ----
    if (this.hold > 0 && (this.hold -= dt) <= 0 && this.path.length) this.step();
    const n = this.next.length, W0 = this.rate * 1.18, WF = clamp(this.rate * 3.3, 11, 19); for (let i = 0; i < n; i++) { if (this.dl[i] > 0) this.dl[i] -= dt; const tj = this.du[i] > 0; if (this.dl[i] <= 0) { if (tj) { this.el[i] += dt; const u = Math.min(1, this.el[i] / this.du[i]); this.tg[i] = this.fr[i] + (this.next[i] - this.fr[i]) * CV[this.cu[i]](u); if (u >= 1) this.tg[i] = this.next[i]; } else this.tg[i] = this.next[i]; } spr(this.st, i, this.tg[i], tj ? WF : W0 * this.rm[i], ZE[GR[i]], dt); spr(this.ad, i, this.add[i], 13, 1, dt); }
    const p = this.st.x.map((v, i) => v + this.ad.x[i] + this.fx[i]); this.p = p; const lie = clamp(p[IDX.lie], 0, 1);
    const loco = clamp(this.gait, 0, 1), bones = this.cat.bones, rootQ = eul(0, this.yaw, 0), tm = this.tum; if (tm) rootQ.multiply(eul(tm.x || 0, 0, tm.z || 0));
    this.breath += dt * this.breathRate * 2.1; const br = (Math.sin(this.breath) * .5 + .5) * this.breathAmp;
    const spN = this.speed / lerp(1, B.size, .6), run = sstep(10, 19, spN), walk = loco * (1 - run), gal = loco * run, stk = sp(this.stalk, this.stage === 'crouch' || /^stalk/.test(this.stage) ? 1 : 0, 6, 1, dt);
    // ---- 步態相位 ----
    // 潛行：步頻慢落嚟，靠每步更長前進；伏低急走先會密步
    this.yrS = sp(this.yrC = this.yrC || S1(0), this.air ? 0 : clamp(this.yr, -4, 4), 16, 1, dt); const spot = clamp(Math.abs(this.yrS) - .5, 0, 2.2) * (1 - sstep(4, 10, spN)) * loco;   // 原地轉：身轉得快過行，要踏密啲先跟得上
    const hz0 = lerp(.90, 2.75, sstep(1, 22, spN)) / Math.sqrt(Math.max(.5, this.legK * B.size)) * lerp(1, lerp(.70, 1.5, sstep(3.8, 6.8, spN)), stk * (1 - run)) + .7 * spot, strideHz = this.speed < .1 ? 0 : hz0; this.phase = (this.phase + dt * (strideHz || (this.moving && loco > .5 && (this.feet.HL.sw || this.feet.HR.sw) ? .8 : 0))) % 1; this.hz = strideHz;
    const ph = this.phase * Math.PI * 2, flex = Math.cos(ph + .22);                              // flex：奔跑時成條脊椎一縮一伸
    // ---- 轉彎：頭先到、胸跟住、盆骨最後，成條身彎成弧形 ----
    const dy = wrapA(this.yaw - this.lastYaw); this.lastYaw = this.yaw; this.yr = lerp(this.yr, dt > 1e-4 ? dy / dt : 0, 1 - Math.exp(-dt * 14));
    let bw = clamp(this.yr * this.spineL * B.size / Math.max(this.speed, 2.3) * .95, -1.25, 1.25); if (this.lead != null) bw = clamp(bw, -Math.abs(this.lead) * 1.5, Math.abs(this.lead) * 1.5); const bend = sp(this.bend, bw * (1 - lie), 8.5, .8, dt), lean = sp(this.lean, clamp(this.yr * this.speed * .011, -.24, .24), 7, .8, dt);
    // 望側面嗰陣，肩膊會跟住擰少少
    const tw = sp(this.twist, clamp(this.hY.x[0] * this.lookW, -2.2, 2.2) * .40 * (1 - lie) * (1 - loco * .6), 4.6, .85, dt);
    // ---- 企定都唔會死板：重心慢慢轉移 ----
    if ((this.stT = (this.stT || 0) - dt) < 0) { this.stG = this.stG > .5 ? .10 : 1; this.stT = this.stG > .5 ? 1.2 + Math.random() * 2 : 2 + Math.random() * 4; } const idle = (1 - loco) * (this.calm ? .2 : 1) * (1 - lie * .7) * sp(this.stC = this.stC || S1(1), this.stG, 1.6, 1, dt), idle0 = (1 - loco) * (this.calm ? .2 : 1) * (1 - lie * .7); if ((this.wsT -= dt) < 0) { this.wsT = 4 + Math.random() * 8; this.wsG = [-1, 0, 1][Math.random() * 3 | 0]; } const ws = sp(this.ws, this.wsG, 2.1, .8, dt) * idle0, hi = sstep(1.2, 1.9, p[1]);
    const wg = sp(this.wigC, this.wiggle, 9, 1, dt), wig = wg * Math.sin(t * 15.5), shk = sp(this.shakeC, this.shakeW, 9, 1, dt);
    const bob = walk * .030 * Math.sin(ph * 2 + .6) + gal * (.11 * Math.sin(ph * 2 + 1.95) + .10 * Math.cos(ph - 4.65)), sway = walk * .095 * Math.sin(ph + .25) * (1 + stk * .4);
    // ---- 盆骨、脊椎 ----
    const acc = sp(this.accC, clamp((this.speed - this.prevSp) / Math.max(dt, 1e-3), -90, 90) * .011 * (this.air ? 0 : 1), 11, .8, dt); this.prevSp = this.speed; this.acc = acc;
    const Pp = V(p[0] + sway + wig * .10 + ws * lerp(.03, .085, hi) + drift(t, 1) * .02 * idle, p[1] - (this.melt || 0) * .10 + bob + drift(t, 2) * .008 * idle - Math.abs(ws) * .015 * hi - Math.abs(acc) * .20 * hi, p[2] - acc * .10 * hi + drift(t, 3) * .015 * idle);
    const prQ = eul((p[3] - acc * 9 * hi - gal * 24 * flex + drift(t, 4) * .7 * idle) * D + this.spDrop, (p[4] - walk * (8.5 + stk * 3) * Math.sin(ph) + wig * 11) * D - bend * .46, (p[5] + walk * 7.5 * Math.cos(ph + .3) + ws * 3.4 * hi + wig * 5 + drift(t, 5) * .8 * idle) * D - lean);
    const crQ = eul((p[6] - acc * 5 * hi + gal * 17 * Math.cos(ph + .05) + drift(t, 6) * .7 * idle) * D + this.spDrop, (p[7] + walk * (7 + stk * 2.5) * Math.sin(ph - .7) - wig * 3 + drift(t, 7) * 1.3 * idle) * D + bend * .54 + tw, (p[8] - walk * 5.5 * Math.cos(ph - .5) - ws * 1.6 * hi + drift(t, 8) * .7 * idle) * D - lean * .7);
    this.mvR = (this.mvR || 0) + ((this.moving ? 1 : 0) - (this.mvR || 0)) * (1 - Math.exp(-dt * 7));
    let extS = 0; const set = (b, o, q) => { bones[BI[b]].compose(o, q, V(1, 1, 1)); };
    const world = new T.Matrix4().compose(this.pos.clone().add(V(0, this.floor + (tm ? (tm.c || 0) * B.size : 0), 0)).sub(tm ? V(0, (tm.c || 0) * B.size, 0).applyQuaternion(rootQ) : V()), rootQ, V(B.size, B.size, B.size)); this.world = world;
    const NS = 20, ln = clamp(p[IDX.len], .8, 1.2) - gal * .055 * flex, ar = p[IDX.arch] + gal * 16 * flex + walk * 3.0 * Math.sin(ph * 2 + .5), L = this.spineL / Math.cos(this.spDrop) * ln, arr = []; let o = Pp.clone();
    for (let i = 0; i <= NS; i++) { const s = i / NS, q = prQ.clone().slerp(crQ, s * .55 + sstep(0, 1, s) * .45); const w1 = Math.sin(s * Math.PI * 2), w2 = Math.sin(s * Math.PI); q.multiply(eul(-ar * w1 * D, walk * 5.0 * Math.sin(ph + 1.1 - s * 3.4) * w2 * D, (shk * 24 * Math.sin(t * 39 - s * 2.8)) * D)); arr.push([o.clone(), q]); o.add(V(0, 0, L / NS).applyQuaternion(q)); }
    const rp = eul(this.spDrop, 0, 0).invert(), sq = i => arr[i][1].clone().multiply(rp); ['pelvis', 'spine1', 'spine2', 'spine3', 'spine4', 'chest'].forEach((b, i) => set(b, arr[i * 4][0], sq(i * 4))); const Cp = arr[NS][0], Cq = sq(NS), Pq = sq(0);
    // 呼吸：先肚後胸；身縮短就變闊（體積唔變）
    const fat = 1 / Math.sqrt(ln), wv = k => (Math.sin(this.breath - k) * .5 + .5) * this.breathAmp; ['spine1', 'spine2', 'spine3', 'spine4'].forEach((b, i) => { const q = wv(i * .28); bones[BI[b]].scale(V(fat * (1 + q * [.022, .034, .032, .018][i]), fat * (1 + q * [.018, .026, .022, .012][i]), 1)); });
    // 瞓低就攤開：貼地嗰面壓扁，兩邊鬆出去
    const mel = this.melt = sp(this.meltC, ({ side: 1, belly: 1, curl: .9, loaf: .85, sphinx: .75, sploot: 1.1, longS: 1.1, longB: 1.1, pretzel: 1, gnaw: .75, chin: .85, cower: .5, buddha: .7, slouch: .5, sidesit: .5, sit: .35 }[this.stage] || 0) * (this.calm ? 1.12 : 1), 3.2, .9, dt);
    if (mel > .01) ['pelvis', 'spine1', 'spine2', 'spine3', 'spine4', 'chest'].forEach((b, i) => { const g = V(0, 1, 0).applyQuaternion(sq(i * 4).invert()), m = mel * [.55, .9, 1, .95, .75, .45][i]; bones[BI[b]].scale(V(1 + m * (.09 - .19 * g.x * g.x), 1 + m * (.09 - .19 * g.y * g.y), 1)); });
    // 肚皮：鬆身嗰嚿會甩嚟甩去、落地會墮一墮
    { const bi = Math.round(this.bellyS * NS), a = arr[bi][0].clone().add(this.bellyO.clone().applyQuaternion(sq(bi))), aw = a.clone().applyMatrix4(world), bl = this.bel; if (!bl.on || Math.hypot(aw.x - bl.x[0], aw.y - bl.x[1], aw.z - bl.x[2]) > 2.5 * B.size) { bl.x = [aw.x, aw.y, aw.z]; bl.v = [0, 0, 0]; bl.on = true; } const vx = this.speed * loco; // 跟住身前進，只計多出嚟嘅晃動
      bl.x[0] += Math.sin(this.yaw) * vx * dt; bl.x[2] += Math.cos(this.yaw) * vx * dt; ['x', 'y', 'z'].forEach((k, i) => spr(bl, i, aw[k], [13, 15, 17][i], .26, dt)); const off = V(bl.x[0] - aw.x, bl.x[1] - aw.y, bl.x[2] - aw.z).applyQuaternion(rootQ.clone().invert()).multiplyScalar(1 / B.size); const l = off.length(), mx = .13; if (l > mx) off.multiplyScalar(mx * (1 + Math.log(l / mx) * .25) / l); a.add(off); set('belly', a, sq(bi)); const q = wv(0); bones[BI.belly].scale(V(fat * (1 + q * .03), 1 + q * .05, 1)); }
    // ---- 頸同頭 ----
    const nb = Cp.clone().add(this.neckO.clone().applyQuaternion(Cq)), hq0 = eul(p[11] * D, p[12] * D, p[13] * D);
    if (this.look && this.lookW > .001) {
      const loc = this.look.clone().applyMatrix4(world.clone().invert()), hc = this.lastHC || nb.clone().add(V(0, .6, .6)), d = loc.sub(hc);
      const ty = Math.atan2(d.x, d.z), by = p[7] * D; const yl = ['sit', 'slouch'].includes(this.stage) ? 2.25 : 1.6; let ya = wrapA(ty - by); if (this.hT && Math.abs(ya) > 2.5 && ya * this.hT.ty < 0) ya = Math.sign(this.hT.ty) * yl; this.tYaw = clamp(ya, -yl, yl) + by * (1 - lie); this.tPit = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -.95, this.stage === 'chin' ? .08 : this.poseName === 'chin' ? .3 : 1.0);   // 下巴擱住雙手：淨係隻眼望落去，個頭唔會插入檯面
    } else { this.tYaw = 0; this.tPit = 0; }
    const hr = this.headRate || 6, hT = this.hT; hT.t += dt; { const e = Math.hypot(this.tYaw - hT.ty, (this.tPit - hT.tp) * 1.2), thr = hr > 10 ? .045 : loco > .4 ? .05 : .13, u = Math.min(1, hT.t / hT.d);
      if (e > thr && u > .55 || e > .035 && hT.t > hT.d + .9) { const k = smoother(u); hT.fy = lerp(hT.fy, hT.ty, k); hT.fp = lerp(hT.fp, hT.tp, k); hT.ty = this.tYaw; hT.tp = this.tPit; hT.t = 0; const amp = Math.hypot(hT.ty - hT.fy, hT.tp - hT.fp); hT.d = clamp((2.0 / hr) * (.42 + amp * .75), .07, 1.6); } }
    const hu = smoother(Math.min(1, hT.t / hT.d)), hw = clamp(hr * 3.4, 12, 30), hY = sp(this.hY, lerp(hT.fy, hT.ty, hu), hw, .82, dt), hP = sp(this.hP, lerp(hT.fp, hT.tp, hu), hw, .88, dt), tilt = sp(this.tiltC, this.tilt || 0, 12, .75, dt);
    this.gx = clamp((this.tYaw - hY) * 1.1, -.45, .45); this.gy = clamp(-(this.tPit - hP) * 1.1, -.35, .35); this.turnV = Math.abs(this.hY.v[0]);
    const lw = this.lookW, hy = hY * lw, hp = hP * lw, hd1 = bend * .42 * (1 - lw * .5), dn = idle * (1 - lw * .4);
    const headQ = hq0.clone().slerp(eul(p[11] * D * .15 + hp, hy, p[13] * D * .5 + tilt), lw).premultiply(eul(0, hd1, 0)); headQ.multiply(eul((this.nod || 0) + drift(t, 9) * .016 * dn, drift(t, 10) * .03 * dn, drift(t, 11) * .02 * dn + shk * .5 * Math.sin(t * 39 + 1.2)));
    const nQ = Cq.clone().multiply(eul(p[9] * D + lw * hp * .245 + gal * .12, p[10] * D + (hy - tw) * .42 + hd1 * .5, 0)), hj = nb.clone().addScaledVector(V(0, 0, 1).applyQuaternion(nQ), this.neckL * (1 + (this.neckStretch || 0)));
    { const wy = hj.y, s = sp(this.headY, wy, loco > .3 ? 7 : 30, 1, dt); hj.y = lerp(wy, s, .8 * loco); hj.x -= sway * .6; }   // 行路時頭好穩
    if (this.headPush) hj.add(this.headPush);
    // 頸係一條曲線，唔係一枝棍
    const d0 = this.neckDir.clone().applyQuaternion(Cq), dH = hj.clone().sub(nb), nl = dH.length(), d1 = dH.clone().normalize(), ct = nb.clone().addScaledVector(d0.clone().lerp(d1, .45).normalize(), nl * .55), mid = nb.clone().multiplyScalar(.25).addScaledVector(ct, .5).addScaledVector(hj, .25);
    const aim = (v, q) => Q().setFromUnitVectors(d0, v.normalize()).multiply(Cq).slerp(headQ, q); set('neck', nb, aim(mid.clone().sub(nb), .12)); set('neck2', mid, aim(hj.clone().sub(ct), .5)); set('head', hj, headQ);
    this.lastHC = hj.clone().add(this.headO.clone().applyQuaternion(headQ)); this.headW = this.lastHC.clone().applyMatrix4(world); this.headQ = headQ; this.headAt = hj.clone(); this.headI = headQ.clone().invert();
    set('jaw', hj.clone().add(this.jawO.clone().applyQuaternion(headQ)), headQ.clone().multiply(eul(this.cat.face.jaw * .62, 0, 0)));
    // 耳仔：各自轉動，有少少彈性
    const e = this.ear, ec = this.earC; ['fwd', 'side', 'back', 'L', 'R'].forEach((k, i) => spr(ec, i, e[k], i > 2 ? 30 : 15, .7, dt)); const eh = clamp(-this.hY.v[0] * .02, -.12, .12);
    for (const [s, k] of [['L', 1], ['R', -1]]) { const tE = ec.x[k > 0 ? 3 : 4], [fw, sd, bk] = ec.x; const q = eul(-.12 * fw + sd * .10 - bk * .55 + tE * .25, k * (-.28 * fw + sd * .85 + bk * 1.15 + Math.abs(tE) * .5) + eh, k * -(sd * .62 + bk * .95 + tE * .1)); set('ear' + s, hj.clone().add(this.earO[s].clone().applyQuaternion(headQ)), headQ.clone().multiply(q)); }
    // ---- 四肢 ----
    const LW = sstep(.25, .75, lie), invW = world.clone().invert(), KN = sp(this.kneadC, this.knead, 6, 1, dt);
    // 慢行約七成時間踏地（多數三隻腳撐住）；一步會拉到太長先至縮短
    const sdw = clamp(3.3 * B.size * hz0 / Math.max(.1, this.speed), .40, .72), off = { HL: 0, FL: .24, HR: .5, FR: .74 }, trot = { HL: 0, FR: .05, HR: .5, FL: .55 }, offR = { HL: 0, HR: .08, FL: .62, FR: .74 }, tr = sstep(8, 11, spN) * (1 - run);
    const T0 = 1 / Math.max(.3, hz0), vel = V(0, 0, this.speed).applyQuaternion(rootQ), track = 1 - .60 * walk - .25 * gal, busy = ['FL', 'FR', 'HL', 'HR'].filter(k => this.feet[k].st).length;
    const yrS = this.yrS, turnBy = (h, T) => { const a = clamp(yrS * T, -1.1, 1.1), x = h.x - this.pos.x, z = h.z - this.pos.z, c = Math.cos(a), n = Math.sin(a), o = h.clone(); o.x = this.pos.x + x * c + z * n; o.z = this.pos.z + z * c - x * n; return o; };   // 轉彎時，腳要踏去轉完之後嗰個位
    for (const k of ['FL', 'FR', 'HL', 'HR']) {
      const i0 = IDX[k], ft = this.feet[k], fore = k[0] === 'F', s = k[1], base = V(p[i0], p[i0 + 1], p[i0 + 2]); let lift = 0, pit = 0;
      if (loco > .01 && !lie) { if (!fore) base.z += .05 * stk * loco; if (acc < 0) base.z -= acc * (fore ? .34 : .28); base.x *= lerp(1, track, loco); const a = (fore ? bend * .62 : -bend * .5) * loco, c = Math.cos(a), n2 = Math.sin(a); base.set(base.x * c + base.z * n2, base.y, base.z * c - base.x * n2); } if (!fore || hi > .5) base.x += ws * .02;
      const homeW = base.clone().applyMatrix4(world); ft.hm = homeW; const gy = this.gnd && !this.air ? this.gnd(homeW.x, homeW.z) : null; if (gy !== null) homeW.y += clamp(gy - this.floor, -.9, .9); if (!this.feetInit) { ft.w.copy(homeW); ft.sw = false; ft.st = null; ft.s = { x: [homeW.x, homeW.y, homeW.z], v: [0, 0, 0] }; ft.ow = S1(); ft.pt = S1(); ft.pole = null; } let carry = false;
      if (this.air) { ft.st = null; ft.sw = false; if (!fore && this.airU < .24 && homeW.distanceTo(ft.w) < 3.2 * B.size) { /* 後腳仲撐住地，成個身拉長 */ } else { carry = true; ft.w.copy(homeW); } }
      else if (this.moving && this.stage !== 'eat') { ft.st = null;
        const sd = lerp(sdw, fore ? .24 : .37, run), ofs = lerp(lerp(off[k], trot[k], tr), offR[k], run), u = (this.phase + 1 - ofs) % 1;
        if (u < sd) { if (ft.sw && this.onStep) this.onStep(k, run); ft.sw = false; const dx = homeW.clone().sub(ft.w); dx.y = 0; const far = (1.7 + run * 1.1) * B.size; if (dx.length() > far) ft.w.addScaledVector(dx, (1 - far / dx.length()) * .5); ft.w.y = homeW.y; pit = sstep(sd * .62, sd, u) * (fore ? .55 : .8 + run * .5); }   // 踏實：腳掌喺地面唔郁
        else { if (!ft.sw) { ft.sw = true; ft.from.copy(ft.w); } const q = (u - sd) / (1 - sd), land = turnBy(homeW, T0 * sd * .5).addScaledVector(vel, T0 * sd * .5); ft.w.lerpVectors(ft.from, land, q < 1 ? 1 - Math.pow(Math.max(0, 1 - smoother(Math.min(1, q * 1.06))), 1.15) : 1); const h = lerp(.24, .5, run) * lerp(.6, 1, this.legK) * (fore ? 1.15 : .85) * (1 + stk * .35); lift = Math.sin(Math.PI * Math.pow(q, .78)) * h; // 手腕先軟軟垂低，落地前先伸直
          pit = fore ? lerp(.55, 1.75, sstep(0, .3, q)) * (1 - sstep(.35, .82, q)) - .22 * sstep(.6, .85, q) * (1 - sstep(.9, 1, q)) : lerp(.75, 1.25, sstep(0, .25, q)) * (1 - sstep(.3, .8, q)) - .25 * sstep(.6, .85, q) * (1 - sstep(.9, 1, q)); if (!fore) { pit *= 1 - .6 * stk; lift *= 1 - .45 * stk; } }
      } else { // 企定：逐隻腳提起、踏去新位，唔會四隻一齊滑
        const dx = Math.hypot(homeW.x - ft.w.x, homeW.z - ft.w.z), air = base.y > .05 || lie > .25 || Math.abs(homeW.y - ft.w.y) > .3;
        if (air) { ft.st = null; ft.w.lerp(homeW, 1 - Math.exp(-dt * Math.max(7, this.rate * 1.9))); }
        else if (ft.st) { const a = ft.st; a.t += dt; const q = Math.min(1, a.t / a.d); ft.w.lerpVectors(ft.from, homeW, smoother(q)); lift = Math.sin(Math.PI * Math.pow(q, .8)) * a.h; pit = Math.sin(Math.PI * Math.min(1, q * 1.35)) * a.h * (fore ? 4 : 3); if (q >= 1) { ft.st = null; if (this.onStep) this.onStep(k, 0); } }
        else { const mate = this.feet[k[0] + (s === 'L' ? 'R' : 'L')], far = dx > .75 * B.size; if (dx > .11 * B.size && (busy < 2 && !mate.st || far)) { ft.from.copy(ft.w); ft.st = { t: 0, d: clamp(.26 * 5 / this.rate, .13, .34) * (far && mate.st ? 1.25 : 1), h: clamp(.07 + dx / B.size * .22, .08, .26) }; } ft.w.y += (homeW.y - ft.w.y) * (1 - Math.exp(-dt * 14)); }
      }
      // 最後一重：腳掌有自己嘅重量，喺世界座標跟住目標走，永遠唔會跳格
      if (carry && this.lastRoot) { ft.s.x[0] += this.pos.x - this.lastRoot[0]; ft.s.x[1] += this.pos.y + this.floor - this.lastRoot[1]; ft.s.x[2] += this.pos.z - this.lastRoot[2]; }
      { const fw = 44 + run * 34, o0 = ft.s.x.slice(); spr(ft.s, 0, ft.w.x, fw, 1, dt); spr(ft.s, 1, Math.max(ft.w.y + lift * B.size, this.rimOver && !this.air ? this.rimOver(ft.s.x[0], ft.s.x[2]) : -9), fw, 1, dt); spr(ft.s, 2, ft.w.z, fw, 1, dt); { const q = ft.s.x, dl = Math.hypot(q[0] - o0[0], q[1] - o0[1], q[2] - o0[2]), mx = (20 + 2.5 * Math.abs(this.speed)) * B.size * dt; if (dl > mx) { const e = mx / dl; for (let c = 0; c < 3; c++) { q[c] = o0[c] + (q[c] - o0[c]) * e; ft.s.v[c] *= e; } } } pit = sp(ft.pt, pit, 34 + run * 20, 1, dt); }
      const loc = V(...ft.s.x).applyMatrix4(invW); if (KN > .01 && fore) { const c = Math.sin(t * 4.6 + (s === 'L' ? 0 : Math.PI)), kn = Math.max(0, c); loc.y += kn * .17 * KN; loc.z += c * .05 * KN; pit += kn * .75 * KN; }
      const ov = this.over && this.over[k], ow = clamp(sp(ft.ow, ov ? ov.w : 0, 30, 1, dt), 0, 1); if (!ov) ft.ovo = null; else { if (ft.ovo !== ov) { ft.ovo = ov; ft.ob = ft.op.clone(); ft.ot = ow > .03 ? 0 : 1; } if (ov.p.lengthSq() > 1e-8) { ft.ot = Math.min(1, ft.ot + dt * 9); ft.op.copy(ft.ob).lerp(ov.p, sstep(0, 1, ft.ot)); } ft.oq += ((ov.pit || 0) - ft.oq) * (1 - Math.exp(-dt * 30)); } if (ow > .002) { loc.lerp(ft.op, ow); pit = lerp(pit, ft.oq, ow); }
      if (fore) {
        // 肩胛係「浮」喺身上：企緊嗰邊會頂高，提腳嗰邊會跌低
        const sh = Cp.clone().add(this['sh' + s].clone().applyQuaternion(Cq)), swing = loc.z - sh.z, sc = V(0, 0, clamp(swing * lerp(.16, .23, loco), -.24, .30)), ris = loco * (.125 + stk * .10) - Math.min(lift, .4) * (.42 + stk * .3) * loco + (lie ? 0 : clamp((loc.y - 1) * .10, 0, .22)); { const lv = loc.clone().add(V(0, .13, 0)).sub(sh).applyQuaternion(Cq.clone().invert()), L0 = this.len['F' + s], full = L0[0] + L0[1] + .26, dd = lv.length(), fw = clamp(lv.z / Math.max(dd, .01), 0, 1), pro = sstep(.74, 1.10, dd / full) * sstep(.15, .75, fw) * .46 * (1 - loco * .45); lv.x *= .45; lv.normalize(); sc.addScaledVector(lv, pro); ft.pro = pro; }
        sh.add(sc.clone().applyQuaternion(Cq)); sh.y += ris * .55;
        const fold = p[i0 + 3] * D + pit * 1.1, pawQ = eul(0, loco * bend * .5, 0).slerp(Cq, LW).multiply(eul(fold, 0, 0)), ball = loc.clone().add(V(0, .13, 0)), hz = Math.atan2(loc.z - sh.z, Math.max(.05, sh.y - loc.y)), flatten = -(1 - lie) * sstep(.5, .95, hz) * 60 * D * (1 - loco), pastQ = pawQ.clone().multiply(eul(flatten - (this.moving ? clamp(pit, 0, 1) * .25 : 0), 0, 0)), wr = ball.clone().add(this['wr' + s].clone().applyQuaternion(pastQ));
        if (loco > .05 && ow < .1) { const mx = sh.y - .62, ex = wr.y - mx; if (ex > -.2) { const dn = (ex > .2 ? ex : (ex + .2) * (ex + .2) / .8) * loco; wr.y -= dn; ball.y = Math.max(.12, ball.y - dn); } }   // 潛行時手腕唔會高過肩膊
        const elev = Math.atan2(loc.y - sh.y, Math.max(.05, Math.hypot(loc.x - sh.x, loc.z - sh.z))), al = (1 - loco) * (1 - LW) * sstep(.6, 1.6, loc.y) * sstep(1.0, .4, fold); const ra = ft.ra = (ft.ra || 0) + ((al > .01 && elev > -.35 ? -(elev + .35) * al : 0) - (ft.ra || 0)) * (1 - Math.exp(-dt * 24)); if (Math.abs(ra) > .004) { const rq = eul(ra, 0, 0); pastQ.premultiply(rq); pawQ.premultiply(rq); wr.copy(ball).add(this['wr' + s].clone().applyQuaternion(pastQ)); }
        { const v = wr.clone().sub(sh), L = v.length(), mn = .60 * sstep(.28, .70, loc.y), g = V(); if (L < mn) { const df = V(0, -.62, .78).applyQuaternion(Cq), k = 1 - L / mn; g.copy(v).addScaledVector(df, k * mn * 1.2).normalize().multiplyScalar(mn).add(sh).sub(wr); } ft.g = (ft.g || V()).lerp(g, 1 - Math.exp(-dt * 26)); if (ft.g.lengthSq() > 1e-5) { wr.add(ft.g); ball.add(ft.g); } }   // 手腕唔會縮到貼住膊頭
        const st = 1 + .075 * sstep(.93, 1.08, wr.distanceTo(sh) / (this.len['F' + s][0] + this.len['F' + s][1])), l1 = this.len['F' + s][0] * st, l2 = this.len['F' + s][1] * st, w0 = wr.clone(), lm = clamp(this.melt || 0, 0, 1) * (1 - LW), pole = V((s === 'L' ? .3 : -.3) * (1 - .8 * lm), -.9 + .95 * lm, -1 - .8 * lm).applyQuaternion(Cq);
        { const dv = wr.clone().sub(sh), dL = Math.max(.05, dv.length()), rv = sstep(-.30, .25, dv.y / dL) * (1 - loco) * (1 - LW), fd = 1 - sstep(.74, 1.0, dL / (l1 + l2)); if (rv > .005) pole.normalize().lerp(V((s === 'L' ? 1 : -1) * (.42 + .25 * fd), -1, -.25 + 1.05 * fd).applyQuaternion(eul(0, p[7] * D, 0)).normalize(), rv); }   // 舉手到塊面：手肘喺胸口前面向下，前臂由外面屈上去，唔會穿過條頸
        let el = (ov && ov.out && pole.normalize().addScaledVector(V(s === 'L' ? 1 : -1, .25, 0).applyQuaternion(eul(0, p[7] * D, 0)), ov.out * ow), this.ik(sh, wr, l1, l2, pole, .19 - LW * 3, Object.assign(ft.pole = ft.pole || {}, { q: Cq, dt, r: 13 + 50 * this.mvR * this.mvR, out: V(s === 'L' ? 1 : -1, 0, 0).applyQuaternion(Cq) }))); ball.add(wr).sub(w0); const X1 = V(1, 0, 0).applyQuaternion(Cq);
        // 手喺塊面上面滑過，唔會穿入個頭：逐點量度，入咗幾深就推返出嚟幾多
        if (ow > .02) { const hp = ft.hp = ft.hp || V(), g = V(), bo = B.bone, mv = V(), nn = V(), M = this.mateRig, mi = M && M.headAt && M.world && M.headW.distanceTo(sh.clone().applyMatrix4(world)) < 4.5 * B.size ? M.world.clone().invert() : null, mk = mi ? M.B.size / B.size : 1, mq = mi ? rootQ.clone().invert().multiply(Q().setFromRotationMatrix(M.world)) : null, near = x => mi || x.distanceTo(this.lastHC) < 1.1 * J.hs, HD = (x, n) => { let d = x.distanceTo(this.lastHC) < 1.1 * J.hs ? this.headD(x, n) : 9; if (mi) { const y = x.clone().applyMatrix4(world).applyMatrix4(mi); if (y.distanceTo(M.lastHC) < 1.2 * M.J.hs) { const n2 = V(), e = M.headD(y, n2) * mk; if (e < d) { d = e; n.copy(n2).applyQuaternion(mq); } } } return d; }; wr.add(hp); ball.add(hp); const tip = V(0, 0, .13 * bo).applyQuaternion(pastQ), mx = (l1 + l2) * .998; let arm = 0;
          for (let it = 0; it < 8; it++) { let hit = 0; mv.set(0, 0, 0); for (const [x, r] of [[ball.clone().add(tip), .105 * bo], [ball, .125 * bo], [wr, .112 * bo]]) if (near(x)) { const e = r - HD(x, nn); if (e > .003) { mv.addScaledVector(nn, e); hit = Math.max(hit, e); } } if (hit) { mv.clampLength(0, hit * 1.1); wr.add(mv); ball.add(mv); g.add(mv); }
            const d = wr.clone().sub(sh), l = d.length(); if (l > mx) { d.multiplyScalar(mx / l - 1); wr.add(d); ball.add(d); g.add(d); }
            // 前臂：手肘沿住膊頭同手腕嗰條軸轉開，長度唔變；仲掂到先連手腕推開少少
            const ax = wr.clone().sub(sh), L = Math.max(.05, ax.length()), xx = clamp((l1 * l1 - l2 * l2 + L * L) / (2 * L), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - xx * xx)); ax.multiplyScalar(1 / L); const c = sh.clone().addScaledVector(ax, xx), put = () => { el.sub(c); el.addScaledVector(ax, -el.dot(ax)); if (el.lengthSq() < 1e-6) el.set(s === 'L' ? 1 : -1, -.5, 0); el.setLength(h).add(c); }; put(); let fe = 0; for (const [q, r] of [[.3, .124], [.6, .142], [.9, .16]]) { const x = wr.clone().lerp(el, q); if (!near(x)) continue; const e = r * bo - HD(x, nn); if (e > .003) { el.addScaledVector(nn, e * 2 / Math.max(.3, q)); if (e > fe) { fe = e; mv.copy(nn); } } } if (fe) { put(); hit = Math.max(hit, fe); if (fe > .015 && arm < .34) { const q = Math.min(.07, fe); arm += q; mv.y = 0; if (mv.lengthSq() < .04) mv.x += s === 'L' ? .3 : -.3; mv.normalize(); wr.addScaledVector(mv, q); ball.addScaledVector(mv, q); g.addScaledVector(mv, q); } } if (!hit) break; }
          hp.add(g).multiplyScalar(Math.exp(-dt * 9)); } else if (ft.hp) ft.hp.multiplyScalar(Math.exp(-dt * 14));
        set('scap' + s, V(...J['scap' + s]).sub(V(...J.chest)).applyQuaternion(Cq).add(Cp).add(sc.multiplyScalar(-.35 + ft.pro * 2.2).applyQuaternion(Cq)).add(V(0, ris * 1.25, 0)), Cq.clone().multiply(eul(clamp(-swing * .30 - ft.pro * .7, -.72, .46), 0, 0)));
        set('hum' + s, sh, this.limbQ(sh, el, X1)); set('rad' + s, el, this.limbQ(el, wr, X1)); if (st > 1) { bones[BI['hum' + s]].scale(V(1, st, 1)); bones[BI['rad' + s]].scale(V(1, st, 1)); } set('paw' + s, wr, pastQ); set('ftoe' + s, ball, pawQ.clone().slerp(pastQ, sstep(.8, 1.4, fold)));
        { const sl = sp(this.spl[k], Math.max(this.splay[k] || 0, sstep(1.0, 1.06, st) * (1 - loco)), 12, .7, dt); if (sl > .01) bones[BI['ftoe' + s]].scale(V(1 + .34 * sl, 1 - .06 * sl, 1 + .16 * sl)); }   // 伸盡時五指張開
      } else {
        const h0 = Pp.clone().add(this['hp' + s].clone().applyQuaternion(Pq)), ball = loc.clone().add(V(0, .12, 0)), kk = p[IDX.knee], sg = s === 'L' ? 1 : -1, [l1, l2, l3] = this.len['H' + s], LS = (l1 + l2 + l3) / 2.454;
        // 伏低時：腳掌喺前面就成隻腳掌貼地，拖喺後面先提腳踭，膝頭先唔會頂穿條背
        const low = this.hlow = (1 - sstep(1.25, 1.75, h0.y / LS)) * (1 - LW) * sstep(-34, -16, p[3]) * (this.air ? 0 : 1) * (1 - sstep(104, 140, p[i0 + 3])), rel = V(ball.x - h0.x, 0, ball.z - h0.z).applyQuaternion(eul(0, -p[4] * D, 0)).z / LS, a0 = clamp(p[i0 + 3] + pit * 34, -100, 178), a = lerp(a0, clamp(66 - 54 * sstep(-.75, .85, rel) + pit * 10, 6, 80), low) * D;
        const md = V(0, Math.sin(a), -Math.cos(a)); md.applyQuaternion(eul(0, sg * kk * .4 * D - bend * .3 * loco, 0).slerp(Pq, LW));
        const hk = ball.clone().addScaledVector(md, l3), h1 = hk.clone(), dl = hk.clone().sub(h0).normalize(), xl = V(1, 0, 0).applyQuaternion(Pq), pole = dl.clone().cross(xl).normalize().addScaledVector(xl, sg * (.10 + kk * .011)), kn = this.ik(h0, hk, l1, l2, pole, .14 + Math.max(stk * .42 * loco, low * .45 * LS) - LW * 3, Object.assign(ft.pole = ft.pole || {}, { q: Pq, dt, r: 13 + 50 * this.mvR * this.mvR, out: xl.clone().multiplyScalar(sg), top: low > .02 ? lerp(h0.y + 1.2, h0.y - .06 * LS, low) : null })), X1 = V(1, 0, 0).applyQuaternion(Pq); ball.add(hk).sub(h1);
        const ext = sstep(-.35, .75, V(0, 0, -1).applyQuaternion(Pq).dot(kn.clone().sub(h0).normalize())); extS += ext * .5;   // 大腿向後伸直時，臀部肌肉會拉長收窄
        set('fem' + s, h0, this.limbQ(h0, kn, X1)); bones[BI['fem' + s]].scale(V(1 - .27 * ext, 1 + .05 * ext, 1 - .12 * ext - .13 * low * (1 - ext))); set('tib' + s, kn, this.limbQ(kn, hk, X1)); set('met' + s, hk, this.limbQ(hk, ball, X1)); set('toe' + s, ball, LW > .01 ? eul(pit * .5, sg * kk * .4 * D, 0).slerp(Pq.clone().multiply(eul(.5, 0, 0)), LW) : p[i0 + 3] < -20 ? this.limbQ(hk, ball, X1).multiply(eul(-.9, 0, 0)) : eul(pit * .5 + sstep(108, 150, a / D) * 1.35, sg * kk * .4 * D, 0));
      }
    }
    if (extS > .001) bones[BI.pelvis].scale(V(1 - .19 * extS, 1, 1 - .05 * extS));
    this.feetInit = true; this.lastRoot = [this.pos.x, this.pos.y + this.floor, this.pos.z];
    // ---- 尾：一節帶一節，有慣性、有甩尾 ----
    let tp = Pp.clone().add(this.tailO.clone().applyQuaternion(Pq)); const TL = J.tailLen, tl = this.tail, tA = this.tailA, up = tl.up || 0, side = this.tailSide;
    const rd = V(0, 0, -1).applyQuaternion(Pq), basePitch = Math.asin(clamp(-rd.y, -1, 1)) / D, baseYaw = Math.atan2(-rd.x, -rd.z) / D; let ap = lerp(p[30], -72, up), ay = p[32]; ap = lie > .5 ? ap : lerp(basePitch * .55 + ap, ap, up);
    const wy = baseYaw + this.yaw / D, dW = this.lastTY == null ? 0 : wrapA((wy - this.lastTY) * D) / D; this.lastTY = wy; const vyw = (Pp.y + this.pos.y - (this.lastPy ?? Pp.y + this.pos.y)) / Math.max(dt, 1e-4), dv = clamp(vyw - (this.lastVy || 0), -4, 4); this.lastPy = Pp.y + this.pos.y; this.lastVy = vyw;
    const rTail = .13 + (B.tailFur > .4 ? .05 : 0), amp = .75 + .35 * drift(t * 1.6, 12);
    for (let i = 0; i < 8; i++) {
      if (Math.abs(dW) < 60) tA.y.x[i] -= dW * clamp(.25 + i * .13, 0, 1); tA.p.v[i] += dv * 5 * i / 7;           // 身轉咗，尾仲留喺原位
      const wv = Math.sin(t * tl.rate * 2.3 - i * .62), swA = (tl.swish * (11 + i * 5.5) * amp + tl.tip * sstep(3.5, 7, i) * 36 * Math.max(0, drift(t * 2.2, 13) + .55)); if (i) { ap += lerp(p[31], i > 5 ? 20 : 3, up); ay += p[33]; }
      const wantP = ap + Math.sin(t * tl.rate * 1.05 + i * .7) * (2.5 + up * 4) + drift(t, 14 + i * .4) * 3 * idle, wantY = ay * side + wv * swA + (walk * 7 * Math.sin(ph + 2.4 - i * .55)) - bend / D * .10 * i; const w = 11.5 - i * .95; spr(tA.p, i, wantP, w, .66, dt); spr(tA.y, i, wantY, w, .60, dt); { const m = Math.max(62 + i * 13, Math.abs(ay) + 22), x = tA.y.x[i]; if (Math.abs(x) > m) { tA.y.x[i] = Math.sign(x) * (m + (Math.abs(x) - m) * Math.exp(-dt * 30)); if (tA.y.v[i] * x > 0) tA.y.v[i] *= .5; } }   // 甩尾唔會穿過個身
      const pt = tA.p.x[i] * D, yw = (baseYaw + tA.y.x[i]) * D, d = V(-Math.sin(yw) * Math.cos(pt), -Math.sin(pt), -Math.cos(yw) * Math.cos(pt));
      const gy = (this.tailFloor || 0) + rTail; if (tp.y + d.y * TL < gy) { const dY = clamp((gy - tp.y) / TL, -.9, .9), h = Math.sqrt(1 - dY * dY), l = Math.hypot(d.x, d.z) || 1; d.set(d.x / l * h, dY, d.z / l * h); }
      const X = V(Math.cos(yw), 0, -Math.sin(yw)), Yb = d.clone().negate(), x = X.addScaledVector(Yb, -X.dot(Yb)).normalize(), y = Yb.clone().cross(x); set('t' + i, tp, Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, Yb))); tp = tp.clone().addScaledVector(d, TL);
    }
    this.tailTip = tp.clone().applyMatrix4(world);
    // 皮膚矩陣
    for (let i = 0; i < bones.length; i++) bones[i].premultiply(world).multiply(this.inv[i]);
    this.cat.u.uFloor.value = this.air || this.edge ? -9 : this.floor + this.pos.y; this.cat.u.uMelt.value = Math.max(0, this.melt); this.cat.u.uLenMul.value = B.size;
    this.jp = i => V(...J[N.BONES[i]]).applyMatrix4(bones[i]); this.cat.face.gaze = [clamp(this.gx + (this.saccX || 0), -.5, .5), clamp(this.gy + (this.saccY || 0), -.4, .4)];
  }
};
})();
