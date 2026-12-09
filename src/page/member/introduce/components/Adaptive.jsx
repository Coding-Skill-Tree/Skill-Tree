// 手機與桌機文字不同時使用；另一個版本用 display: none 隱藏，螢幕閱讀器也只會讀到一份。
function Adaptive({ text }) {
  if (text.mobile === text.desktop) return text.desktop;
  return (
    <>
      <span className="only-mobile">{text.mobile}</span>
      <span className="only-desktop">{text.desktop}</span>
    </>
  );
}

export default Adaptive;
