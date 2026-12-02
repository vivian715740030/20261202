let p5Controller = null; // 保存 p5.js 實例以供主迴圈與介面共用
const SERVER_URL = "https://cfchen58.synology.me:3443"; // 指定老師提供的全班共用多人伺服器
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
    initializeMultiplayer(); // 場景與角色準備完成後連線至全班多人伺服器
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
  drawRemotePlayerNames(p); // 在其他連線玩家角色上方繪製暱稱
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
    const partialProgress = index === stampPoints.length - 1 && stamp.questionsCompleted > 0 ? ` ${stamp.questionsCompleted}/${stamp.requiredQuestions}` : ""; // 顯示最後地點已完成的題目輪次
    p.text(`${String(index + 1).padStart(2, "0")} ${stamp.name}${partialProgress}${stamp.collected ? " ✓" : (stamp.wrong ? " ✕" : "")}`, labelX + labelWidth / 2, labelY + labelHeight / 2); // 顯示編號、題目輪次與答題狀態符號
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
  p.text(`答對 ${multiplayerCorrectCount} / 6 題（完成 ${collectedCount} / 5 個地點）`, 34, 51); // 顯示六題答對數與五個地點完成數
  for (let index = 0; index < 6; index += 1) { // 逐一顯示六道數學題的答題符號
    const stamp = stampPoints[index < 4 ? index : 4]; // 將第五與第六題都對應至最後一個集章地點
    const completed = index < 4 ? stamp.collected : (index === 4 ? stamp.questionsCompleted >= 1 : stamp.collected); // 判斷各題是否已正確完成
    const wrong = stamp.wrong && (index < 4 || index - 4 === stamp.questionsCompleted); // 只在目前答錯題目對應的進度位置顯示叉號
    const itemX = 34 + index * 44; // 計算六個答題符號的水平位置
    p.fill(completed ? "#91d29d" : (wrong ? "#f08c83" : "#b7c9c1")); // 依答題狀態設定勾、叉或待答符號顏色
    p.textSize(15); // 設定每題進度符號文字大小
    p.text(`${index + 1} ${completed ? "✓" : (wrong ? "✕" : "○")}`, itemX, 76); // 顯示題目編號、答對勾號、答錯叉號或空心待答圈
  } // 結束六道數學題進度繪製
  if (multiplayerCorrectCount === 6 && collectedCount === stampPoints.length) { // 六題與五個集章地點全數完成時顯示通關訊息
    const availableWidth = p.width - (p.width <= 520 ? 225 : 260); // 保留右側角色外觀面板的完成訊息空間
    const messageWidth = Math.min(390, availableWidth - 36); // 依未被外觀面板遮住的畫面寬度設定訊息面板
    const messageX = (availableWidth - messageWidth) / 2; // 將完成訊息置中在地圖可視區域
    const messageY = Math.max(100, p.height * 0.18); // 將完成訊息面板放在畫面上方中央
    p.fill(32, 74, 54, 242); // 設定完成訊息的森林綠面板底色
    p.rect(messageX, messageY, messageWidth, 58, 18); // 繪製完成訊息圓角面板
    p.fill("#f7f3d9"); // 設定完成訊息文字顏色
    p.textAlign(p.CENTER, p.CENTER); // 將完成訊息置中
    p.textSize(17); // 設定完成訊息文字大小
    p.text("恭喜完成！六道數學題全部答對", messageX + messageWidth / 2, messageY + 29); // 在未遮擋的完成面板內顯示六題通關訊息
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
  p.text(`${String(activeQuiz.stampIndex + 1).padStart(2, "0")} ${stamp.name}・第 ${stamp.questionsCompleted + 1}/${stamp.requiredQuestions} 題`, panelX + 18, panelY + 15); // 顯示地點編號與目前題目輪次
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
function drawRemotePlayerNames(p) { // 使用 p5.js 實例在其他玩家角色上方繪製暱稱
  if (!remotePlayers || !camera) return; // 尚未建立遠端玩家資料或攝影機時略過繪製
  p.textSize(11); // 設定遠端玩家暱稱文字大小
  p.textAlign(p.CENTER, p.CENTER); // 將遠端玩家暱稱置中對齊
  remotePlayers.forEach((remote) => { // 逐一繪製目前在線玩家的暱稱
    if (!remote.name || !remote.object) return; // 忽略暱稱或角色模型尚未取得的玩家
    const screen = projectWorldPoint(remote.object.position.clone().add(new THREE.Vector3(0, 2.85, 0))); // 將遠端玩家頭上方位置投影至畫面
    if (!screen.visible) return; // 遠端玩家位於鏡頭外時不顯示暱稱
    const labelWidth = Math.max(64, Math.min(150, p.textWidth(remote.name) + 20)); // 依暱稱長度調整遠端名稱標籤寬度
    const labelX = p.constrain(screen.x, labelWidth / 2 + 6, p.width - labelWidth / 2 - 6); // 將遠端暱稱標籤限制在畫面範圍內
    p.noStroke(); // 移除遠端暱稱標籤外框
    p.fill(32, 48, 47, 205); // 設定遠端暱稱深色底板
    p.rect(labelX - labelWidth / 2, screen.y - 42, labelWidth, 22, 11); // 在遠端玩家頭部上方繪製膠囊底板
    p.fill("#ffffff"); // 設定遠端暱稱文字顏色
    p.text(remote.name, labelX, screen.y - 31); // 顯示其他玩家的伺服器暱稱
  }); // 結束遠端玩家暱稱繪製
} // 結束遠端玩家暱稱繪製函式
function initializeMultiplayer() { // 綁定伺服器事件並啟動多人連線
  const statusElement = document.getElementById("mp-status"); // 取得多人連線狀態文字
  const rankElement = document.getElementById("mp-rank"); // 取得多人排行榜清單
  const chatLog = document.getElementById("mp-chat-log"); // 取得多人聊天訊息區
  const chatForm = document.getElementById("mp-chat-form"); // 取得多人聊天送出表單
  const chatInput = document.getElementById("mp-chat-input"); // 取得多人聊天輸入欄位
  const nicknameInput = document.getElementById("player-nickname"); // 取得玩家暱稱輸入欄位
  const roleInput = document.getElementById("player-role"); // 取得玩家角色編號選單
  if (!window.MP) { if (statusElement) statusElement.textContent = "找不到 mp.js，請確認檔案已載入"; return; } // MP 程式缺失時明確顯示載入錯誤
  const selectedRole = () => Number(roleInput ? roleInput.value : 0); // 取得伺服器使用的數字角色編號
  const connect = () => window.MP.connect(SERVER_URL, { name: playerNickname.trim().slice(0, 12) || "玩家", look: selectedRole(), room: "" }); // 依伺服器 API 使用暱稱、角色編號與預設房間連線
  window.MP.on("status", (status, message) => { if (statusElement) statusElement.textContent = message || status; }); // 顯示伺服器連線、離線或錯誤狀態
  window.MP.on("welcome", (info) => { // 成功加入房間後同步玩家外觀與題目進度
    if (nicknameInput && info.name) nicknameInput.value = info.name; // 將伺服器採用的暱稱顯示在設定欄位
    playerNickname = info.name || playerNickname; // 將本機暱稱更新成伺服器確認的名稱
    window.MP.progress(multiplayerCorrectCount, firstTryCorrectCount); // 將目前六題答題進度同步至老師伺服器
    publishPlayerAppearance(); // 將玩家設定的外觀傳送給同房間玩家
  }); // 結束伺服器加入事件處理
  window.MP.on("players", (players) => syncRemotePlayers(players)); // 依伺服器玩家快照建立、更新或移除遠端角色
  window.MP.on("rank", (ranking) => renderMultiplayerRank(rankElement, ranking)); // 更新老師伺服器傳來的排行榜
  window.MP.on("chat", (message) => appendChatMessage(chatLog, message)); // 將老師伺服器傳來的聊天訊息加入訊息區
  window.MP.onMessage("playerAppearance", (appearance, senderId) => applyRemoteAppearance(senderId, appearance)); // 接收並套用其他玩家透過官方自訂訊息傳送的外觀
  if (chatForm && chatInput) chatForm.addEventListener("submit", (event) => { // 綁定多人聊天表單送出事件
    event.preventDefault(); // 避免聊天表單送出時重新載入頁面
    const text = chatInput.value.trim(); // 移除聊天訊息前後空白
    if (!text) return; // 忽略空白聊天訊息
    if (!window.MP.joined) { if (statusElement) statusElement.textContent = "尚未連線，訊息未送出"; return; } // 未連線時提示使用者而不假裝送出訊息
    window.MP.chat(text); // 使用老師提供的聊天 API 傳送訊息
    chatInput.value = ""; // 成功送出後清空聊天輸入欄位
  }); // 結束聊天表單事件綁定
  if (nicknameInput) nicknameInput.addEventListener("change", () => { // 暱稱編輯完成時通知伺服器更新名稱
    playerNickname = nicknameInput.value.trim().slice(0, 12) || "玩家"; // 清理暱稱並限制最多十二個字元
    nicknameInput.value = playerNickname; // 將清理後的暱稱回填至輸入欄
    if (window.MP.joined) window.MP.rename(playerNickname); // 使用官方暱稱 API 重新加入房間
  }); // 結束暱稱更新事件綁定
  if (roleInput) roleInput.addEventListener("change", connect); // 角色編號改變時以新外觀編號重新連線
  connect(); // 使用指定伺服器網址與目前角色資料開始多人連線
} // 結束多人連線初始化函式
function publishPlayerAppearance() { // 將本機角色外觀透過官方自訂訊息廣播
  if (!window.MP || !window.MP.joined) return; // 尚未連線時不嘗試傳送外觀資料
  window.MP.send("playerAppearance", { shirtColor: characterSettings.shirtColor, hairColor: characterSettings.hairColor, hat: characterSettings.hat, backpack: characterSettings.backpack, pet: characterSettings.pet }); // 使用 MP.send 傳送角色顏色及配件狀態
} // 結束本機外觀廣播函式
function renderMultiplayerRank(element, ranking) { // 將伺服器排行榜安全地繪製至 HTML 清單
  if (!element) return; // 排行榜介面不存在時略過更新
  const entries = Array.isArray(ranking) ? ranking : (ranking && (ranking.rank || ranking.list || ranking.players)); // 支援伺服器常見陣列或包裝物件格式
  element.replaceChildren(); // 移除上一份排行榜資料
  if (!Array.isArray(entries) || entries.length === 0) { const item = document.createElement("li"); item.textContent = "目前尚無完成紀錄"; element.appendChild(item); return; } // 沒有可顯示紀錄時提供明確狀態
  entries.slice(0, 10).forEach((entry, index) => { // 最多顯示十筆伺服器排行
    const item = document.createElement("li"); // 建立單一排名清單項目
    const name = entry && (entry.name || entry.nickname) ? String(entry.name || entry.nickname) : "玩家"; // 取得並清理排行榜玩家暱稱
    const correct = entry && (Number.isFinite(entry.n) ? entry.n : entry.correct); // 取得伺服器回傳的答對題數
    item.textContent = `${entry && entry.order ? entry.order : index + 1}. ${name}${Number.isFinite(correct) ? ` · ${correct}/6` : ""}`; // 以純文字顯示排名、暱稱與答對數
    element.appendChild(item); // 將排名項目加入介面清單
  }); // 結束排行榜資料繪製
} // 結束伺服器排行榜繪製函式
function appendChatMessage(element, message) { // 將伺服器聊天訊息以純文字安全加入聊天視窗
  if (!element || !message) return; // 聊天區或訊息不存在時略過處理
  const line = document.createElement("div"); // 建立單行聊天訊息
  const sender = message.sys ? "系統" : String(message.name || "玩家"); // 將系統訊息與玩家訊息分別標示
  line.textContent = `${sender}：${String(message.text || "")}`; // 使用 textContent 防止訊息內容被解讀成 HTML
  element.appendChild(line); // 將訊息行加入聊天紀錄
  while (element.childElementCount > 30) element.firstElementChild.remove(); // 限制畫面只保留最近三十則聊天內容
  element.scrollTop = element.scrollHeight; // 新訊息抵達時自動捲動至最下方
} // 結束聊天訊息繪製函式
new p5(islandSketch); // 建立 p5.js 實例並啟動專案主迴圈
