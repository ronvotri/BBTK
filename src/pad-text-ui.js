// Keep draft edits private until OK. Never submit an enclosing form or transaction.
const padText=document.createElement('dialog');
padText.id='padText';
padText.setAttribute('aria-label','Bàn phím tay cầm');
padText.innerHTML='<output aria-live="polite"></output><div id="padKeys"></div>';
document.body.append(padText);
let padTextField=null;
function openPadText(field){
 padTextField=field;
 padText.firstChild.textContent=field.value;
 padText.showModal();
 padMenuFocus($('padKeys').firstChild);
}
function finishPadText(apply){
 const field=padTextField;
 padTextField=null;
 padText.close();
 if(!field?.isConnected||!field.closest('dialog[open],#sidePanel'))return;
 if(apply){
  field.value=padText.firstChild.textContent;
  field.dispatchEvent(new Event('input',{bubbles:true}));
  if(field.isConnected)field.dispatchEvent(new Event('change',{bubbles:true}));
 }
 if(padIsFocusable(field))padMenuFocus(field);
}
padText.oncancel=e=>{e.preventDefault();finishPadText(false);};
for(const key of [...'1234567890QWERTYUIOPASDFGHJKL-ZXCVBNM.','␣','⌫','Xóa','OK']){
 const button=document.createElement('button');
 button.type='button';button.textContent=key;
 button.onclick=()=>{
  const out=padText.firstChild;
  if(key==='OK')return finishPadText(true);
  if(key==='Xóa')out.textContent='';
  else if(key==='⌫')out.textContent=out.textContent.slice(0,-1);
  else if(padTextField.maxLength<0||out.textContent.length<padTextField.maxLength)out.textContent+=key==='␣'?' ':key.toLowerCase();
 };
 $('padKeys').append(button);
}
