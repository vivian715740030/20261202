let p5Controller = null; // 保存 p5.js 實例以供主迴圈與介面共用
const islandSketch = (p) => { // 以 p5.js 實例模式建立本專案的主迴圈
  p.setup = () => { // 在 p5.js 實例初始化時建立畫布與 Three.js 場景
    const controlCanvas = p.createCanvas(p.windowWidth, p.windowHeight); // 建立覆蓋場景且透明的介面畫布
    controlCanvas.position(0, 0); // 將介面畫布固定在視窗左上角
    controlCanvas.style("position", "fixed"); // 讓介面畫布隨視窗固定顯示
    controlCanvas.style("inset", "0"); // 讓介面畫布貼齊視窗邊緣
    controlCanvas.style("z-index", "1"); // 將 p5.js 介面畫布放在 3D 場景上方
    controlCanvas.style("pointer-events", "none"); // 讓滑鼠事件可以穿透畫布到 3D 場景
    p.pixelDensity(1); // 避免介面畫布使用不必要的高解析度
    p5Controller = p; // 保存 p5 實例供地圖標籤與 HUD 繪圖函式使用
    initScene(p.width, p.height); // 初始化 Three.js 場景並傳入實例畫布尺寸
  }; // 結束 p5.js 實例初始化函式
  p.draw = () => { // 使用 p5.js 實例 draw 作為唯一的場景動畫主迴圈
    renderScene(p.deltaTime, p); // 由 p5.js 主迴圈更新角色、攝影機及 Three.js 畫面
    drawSceneOverlay(p); // 由 p5.js 實例繪製集章標籤、進度、暱稱與說明
  }; // 結束 p5.js 實例動畫函式
  p.keyPressed = () => { // 阻止方向鍵操作遊戲時捲動瀏覽器頁面
    if ([p.LEFT_ARROW, p.RIGHT_ARROW, p.UP_ARROW, p.DOWN_ARROW].includes(p.keyCode)) return false; // 遊戲方向鍵由玩家移動控制並取消瀏覽器預設捲動
    return true; // 保留其他按鍵的預設行為
  }; // 結束 p5.js 實例鍵盤事件函式
  p.windowResized = () => { // 視窗尺寸改變時同步調整兩種畫布
    p.resizeCanvas(p.windowWidth, p.windowHeight); // 更新 p5.js 介面畫布尺寸
    resizeScene(p.width, p.height); // 更新 Three.js 渲染器與透視攝影機比例
  }; // 結束 p5.js 實例視窗尺寸函式
}; // 結束 p5.js 實例模式草圖定義
function drawSceneOverlay(p) { // 以指定的 p5.js 實例在 3D 場景上方繪製介面
  p.clear(); // 清除上一影格並保留 Three.js 場景可見
  if (!stampPoints || !camera) return; // 場景尚未初始化時略過介面繪製
  drawStampLabels(p); // 投影並繪製五個集章點的白色膠囊標籤
  drawStampHud(p); // 繪製玩家集章進度與地點說明
  drawQuizPanel(p); // 顯示目前地點的四選一數學考題
  drawPlayerNickname(p); // 在玩家角色上方繪製目前暱稱
} // 結束 p5.js 介面繪製函式
function projectWorldPoint(position) { // 將 Three.js 世界座標轉換成 p5.js 畫布座標
  const projected = position.clone().project(camera); // 使用目前攝影機將世界座標投影至標準化螢幕座標
  return { x: (projected.x * 0.5 + 0.5) * p5Controller.width, y: (-projected.y * 0.5 + 0.5) * p5Controller.height, visible: projected.z >= -1 && projected.z <= 1 }; // 回傳畫布位置與是否位於攝影機前方
} // 結束世界座標投影函式
function drawStampLabels(p) { // 使用 p5.js 實例繪製五個可點擊的白色集章標籤
  stampLabelHits = []; // 清除上一影格的標籤點擊範圍
  p.textAlign(p.CENTER, p.CENTER); // 設定標籤文字置中對齊
  p.textSize(13); // 設定標籤文字大小
  stampPoints.forEach((stamp, index) => { // 逐一繪製地圖上的集章點標籤
    const screen = projectWorldPoint(stamp.position.clone().add(new THREE.Vector3(0, 1.55, 0))); // 將標籤錨點投影至畫面
    if (!screen.visible) return; // 標籤在鏡頭外時略過繪製
    const labelWidth = 122; // 設定膠囊標籤寬度
    const labelHeight = 30; // 設定膠囊標籤高度
    const staggerOffsets = [-20, 34, -42, 35, -70]; // 分散成對標籤並為右側標籤預留位置
    const staggerY = staggerOffsets[index]; // 依集章編號取得標籤錯開距離
    let labelY = p.constrain(screen.y + staggerY - labelHeight / 2, 8, p.height - labelHeight - 8); // 限制交錯標籤不超出畫面上下邊界
    const panelSafeRight = p.width - (p.width <= 520 ? 225 : 260); // 保留右側角色設定面板的畫面範圍
    const labelMaxX = Math.max(8, panelSafeRight - labelWidth - 8); // 計算不遮住設定面板的標籤最右位置
    const labelX = p.constrain(screen.x - labelWidth / 2, 8, labelMaxX); // 將標籤限制在控制面板左側且不超出視窗
    for (let attempt = 0; attempt < stampLabelHits.length; attempt += 1) { // 依序避開鏡頭投影後互相重疊的膠囊標籤
      const overlap = stampLabelHits.find((hit) => labelX < hit.right && labelX + labelWidth > hit.left && labelY < hit.bottom && labelY + labelHeight > hit.top); // 找出與目前標籤重疊的既有標籤
      if (!overlap) break; // 沒有重疊時保留目前投影位置
      const below = overlap.bottom + 8; // 優先嘗試將標籤移至既有標籤下方
      const above = overlap.top - labelHeight - 8; // 計算無法下移時的上方候選位置
      labelY = below <= p.height - labelHeight - 8 ? below : Math.max(8, above); // 在畫面範圍內選擇不重疊的位置
    } // 結束標籤互相避讓迴圈
    p.noStroke(); // 移除標籤外框
    p.fill(23, 45, 48, 65); // 設定標籤下方柔和陰影
    p.rect(labelX + 1, labelY + 3, labelWidth, labelHeight, 16); // 繪製標籤柔和陰影
    p.fill(250, 250, 246, 245); // 設定白色膠囊標籤底色
    p.rect(labelX, labelY, labelWidth, labelHeight, 16); // 繪製圓角膠囊標籤底板
    p.fill(stamp.collected ? "#397c58" : (stamp.wrong ? "#a8483f" : "#374b48")); // 依答對、答錯或尚未挑戰設定標籤文字顏色
    p.text(`${String(index + 1).padStart(2, "0")} ${stamp.name}${stamp.collected ? " ✓" : (stamp.wrong ? " ✕" : "")}`, labelX + labelWidth / 2, labelY + labelHeight / 2); // 顯示編號、名稱與答題狀態符號
    stampLabelHits.push({ index, left: labelX, top: labelY, right: labelX + labelWidth, bottom: labelY + labelHeight }); // 保存標籤畫面範圍供滑鼠點擊判定
  }); // 結束集章標籤繪製迴圈
} // 結束集章標籤繪製函式
function drawStampHud(p) { // 使用 p5.js 實例顯示集章進度與目前地點說明
  const collectedCount = stampPoints.filter((stamp) => stamp.collected).length; // 計算玩家已取得的印章數量
  p.noStroke(); // 移除資訊面板外框
  p.fill(32, 48, 47, 232); // 設定半透明深色資訊面板底色
  p.rect(18, 18, 310, 94, 14); // 繪製左上角數學答題進度面板
  p.textAlign(p.LEFT, p.TOP); // 設定進度資訊靠左上對齊
  p.fill("#f2d47a"); // 設定進度標題的暖黃色
  p.textSize(15); // 設定進度標題文字大小
  p.text("數學集章挑戰", 34, 28); // 顯示數學挑戰進度標題
  p.fill("#e9f1ed"); // 設定進度數字文字顏色
  p.textSize(13); // 設定進度數字文字大小
  p.text(`答對 ${collectedCount} / ${stampPoints.length} 題`, 34, 51); // 顯示已答對的題目數量
  stampPoints.forEach((stamp, index) => { // 逐一顯示五個集章點的答題符號
    const itemX = 36 + index * 54; // 計算各題進度符號的水平位置
    p.fill(stamp.collected ? "#91d29d" : (stamp.wrong ? "#f08c83" : "#b7c9c1")); // 依答題狀態設定勾、叉或待答符號顏色
    p.textSize(15); // 設定每題進度符號文字大小
    p.text(`${String(index + 1).padStart(2, "0")} ${stamp.collected ? "✓" : (stamp.wrong ? "✕" : "○")}`, itemX, 76); // 顯示編號、答對勾號、答錯叉號或空心待答圈
  }); // 結束五個地點進度繪製
  if (collectedCount === stampPoints.length) { // 所有印章完成時顯示通關訊息
    const availableWidth = p.width - (p.width <= 520 ? 225 : 260); // 保留右側角色外觀面板的完成訊息空間
    const messageWidth = Math.min(390, availableWidth - 36); // 依未被外觀面板遮住的畫面寬度設定訊息面板
    const messageX = (availableWidth - messageWidth) / 2; // 將完成訊息置中在地圖可視區域
    const messageY = Math.max(100, p.height * 0.18); // 將完成訊息面板放在畫面上方中央
    p.fill(32, 74, 54, 242); // 設定完成訊息的森林綠面板底色
    p.rect(messageX, messageY, messageWidth, 58, 18); // 繪製完成訊息圓角面板
    p.fill("#f7f3d9"); // 設定完成訊息文字顏色
    p.textAlign(p.CENTER, p.CENTER); // 將完成訊息置中
    p.textSize(17); // 設定完成訊息文字大小
    p.text("恭喜完成！五個數學挑戰全部答對", messageX + messageWidth / 2, messageY + 29); // 在未遮擋的完成面板內顯示答題完成訊息
  } // 結束集章完成訊息判斷
} // 結束集章資訊面板繪製函式
function drawQuizPanel(p) { // 使用 p5.js 實例顯示目前地點的數學題目與四個答案按鈕
  quizAnswerHits = []; // 清除上一影格的答案按鈕點擊範圍
  if (!activeQuiz) return; // 沒有待回答的題目時隱藏整個考題面板
  const stamp = stampPoints[activeQuiz.stampIndex]; // 取得目前考題所屬地點
  const question = quizQuestionBanks[activeQuiz.stampIndex][activeQuiz.questionIndex]; // 取得目前地點輪替出的數學題目
  const mapAreaWidth = Math.max(280, p.width - (p.width <= 520 ? 225 : 350)); // 保留右側角色外觀面板並計算地圖可用寬度
  const panelWidth = Math.min(440, mapAreaWidth - 24, p.width - 32); // 讓考題面板完整位於地圖可用範圍內
  const panelHeight = 226; // 設定包含題目與四個選項的面板高度
  const panelX = (mapAreaWidth - panelWidth) / 2; // 將考題面板置中於避開設定面板的地圖區域
  const panelY = Math.max(124, p.height - panelHeight - 24); // 將面板放在畫面下方且避開左上進度
  p.noStroke(); // 移除考題面板外框
  p.fill(32, 48, 47, 245); // 設定深色考題面板底色
  p.rect(panelX, panelY, panelWidth, panelHeight, 18); // 繪製考題面板圓角底板
  p.textAlign(p.LEFT, p.TOP); // 設定題目文字靠左上對齊
  p.fill("#f2d47a"); // 設定地點標題為暖黃色
  p.textSize(13); // 設定地點標題文字大小
  p.text(`${String(activeQuiz.stampIndex + 1).padStart(2, "0")} ${stamp.name}・數學挑戰`, panelX + 18, panelY + 15); // 顯示地點編號、名稱與挑戰類型
  p.fill("#f5f2e7"); // 設定數學題目文字顏色
  p.textSize(21); // 設定數學題目文字大小
  p.text(question.question, panelX + 18, panelY + 42); // 顯示目前的數學選擇題題幹
  const gap = 10; // 設定答案按鈕之間的間距
  const buttonWidth = (panelWidth - 46) / 2; // 計算兩欄答案按鈕的寬度
  const buttonHeight = 48; // 設定每個答案按鈕的高度
  question.options.forEach((option, optionIndex) => { // 逐一繪製四個數學選擇題答案
    const column = optionIndex % 2; // 計算目前選項所在的欄位
    const row = Math.floor(optionIndex / 2); // 計算目前選項所在的列
    const buttonX = panelX + 18 + column * (buttonWidth + gap); // 計算答案按鈕的水平位置
    const buttonY = panelY + 82 + row * (buttonHeight + gap); // 計算答案按鈕的垂直位置
    p.fill(72, 99, 89, 245); // 設定答案按鈕的柔和綠色底色
    p.rect(buttonX, buttonY, buttonWidth, buttonHeight, 11); // 繪製圓角答案按鈕底板
    p.fill("#ffffff"); // 設定答案文字顏色為白色
    p.textAlign(p.CENTER, p.CENTER); // 將答案文字置中
    p.textSize(15); // 設定答案選項文字大小
    p.text(`${String.fromCharCode(65 + optionIndex)}. ${option}`, buttonX + buttonWidth / 2, buttonY + buttonHeight / 2); // 顯示選項英文字母與答案數值
    quizAnswerHits.push({ optionIndex, left: buttonX, top: buttonY, right: buttonX + buttonWidth, bottom: buttonY + buttonHeight }); // 保存答案按鈕範圍供 Three.js 畫布點擊判定
  }); // 結束四個答案選項繪製
} // 結束數學考題面板繪製函式
function drawPlayerNickname(p) { // 使用 p5.js 實例在玩家角色頭部上方繪製暱稱
  if (!playerCharacter || !playerNickname.trim()) return; // 玩家角色或暱稱不存在時略過繪製
  const screen = projectWorldPoint(playerCharacter.position.clone().add(new THREE.Vector3(0, 2.85, 0))); // 將玩家頭上方位置投影至畫布
  if (!screen.visible) return; // 玩家位於鏡頭外時不顯示暱稱
  p.textSize(12); // 設定玩家暱稱文字大小
  const labelWidth = Math.max(64, Math.min(180, p.textWidth(playerNickname) + 24)); // 依暱稱長度調整圓角標籤寬度
  const labelCenterX = p.constrain(screen.x + 56, labelWidth / 2 + 8, p.width - labelWidth / 2 - (p.width <= 520 ? 220 : 260)); // 將暱稱稍微移至角色右側並避開外觀面板
  p.noStroke(); // 移除暱稱標籤外框
  p.fill(32, 48, 47, 210); // 設定深色暱稱標籤底色
  p.rect(labelCenterX - labelWidth / 2, screen.y - 58, labelWidth, 26, 13); // 將玩家暱稱膠囊放在頭部上方並避開集章標籤
  p.fill("#ffffff"); // 設定玩家暱稱文字為白色
  p.textAlign(p.CENTER, p.CENTER); // 將玩家暱稱置中
  p.text(playerNickname, labelCenterX, screen.y - 45); // 顯示玩家輸入的暱稱
} // 結束玩家暱稱繪製函式
new p5(islandSketch); // 建立 p5.js 實例並啟動專案主迴圈
