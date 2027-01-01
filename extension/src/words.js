// Написи на кнопках FACEIT усіма його мовами: так кнопку видно незалежно від мови сторінки.
// Взято з файлів перекладу самого FACEIT (грудень 2026).
(function (root) {
  "use strict";
  const WORDS = {
    accept: ["Accept", "Accepter", "Acceptera", "Aceitar", "Aceptado", "Akzeptieren", "I-accept", "Kabul et", "Prihvati", "Terima", "Zaakceptuj", "Chấp nhận", "Elfogadás", "Hyväksy", "Přijmout", "Прийняти", "Принять", "Прифати", "قبول", "ยอมรับ", "同意する", "接受", "수락"],
    decline: ["Ablehnen", "Decline", "Odbij", "Pokles", "Rechazar", "Recusar", "Reddet", "Refuser", "Tanggihan", "Tolak", "Elutasítás", "Hylkää", "Nedgång", "Odrzuć", "Từ chối", "Відхилити", "Одбиј", "Отклонить", "يتناقص", "ปฏิเสธ", "却下", "拒绝", "거부"],
    matchReady: ["Jogo preparado", "Match bereit", "Match ready", "Match redo", "Ottelu valmis", "Partida lista", "Partida pronta", "Perlawanan sedia", "Ready na ang match", "Rozgrywka gotowa", "A mérkőzés készen áll", "Match prêt", "Maç hazır", "Meč je spreman", "Trận đấu đã sẵn sàng", "Zápas připraven", "Матч найден", "Натпреварот е подготвен", "المباراة جاهزة", "การแข่งขันพร้อมแล้ว", "比赛已就绪", "試合を行えます", "경기 준비"],
    acceptInvite: ["Accept Invite", "Accepter l'invitation", "Acceptera inbjudan", "Aceitar convite", "Daveti Kabul Et", "Einladung annehmen", "Prihvati poziv", "Zaakceptuj zaproszenie", "Aceptar invitación", "Hyväksy kutsu", "Meghívás elfogadása", "Přijmout pozvánku", "Прийняти запрошення", "Принять приглашение", "Прифати покана", "قبول الدعوة", "接受邀请"],
    ban: ["Ban", "Banir", "Baniraj", "Banla", "Bann", "Bannir", "I-ban", "Larangan", "Prohibir", "Estä", "Lệnh cấm", "Stäng av", "Zákaz", "Блок", "Заборонити", "Забрана", "المنع", "แบน", "封禁", "接続を禁止", "금지"],
    pick: ["Choisir", "Escolha", "Escolher", "Kutip", "Odaberi", "Pick", "Piliin", "Valitse", "Vyber si", "Wahl", "Wskazanie", "Chọn", "Elección", "Kiválasztás", "Seç", "Välj", "Вибір", "Выбрать", "Избери", "قطف او يقطف", "เลือก", "挑选", "選抜", "선택"],
  };
  // Порівнюємо малими літерами: великі FACEIT малює стилями.
  for (const key of Object.keys(WORDS)) WORDS[key] = WORDS[key].map((x) => x.toLowerCase());
  root.FCS.WORDS = WORDS;
})(globalThis);
