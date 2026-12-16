/* Reuse existing controls and listeners; group presentation only. */
(function(){
 const root=document.querySelector('[data-panel="settings"]');
 const get=id=>document.getElementById(id);
 const node=(tag,cls)=>{const el=document.createElement(tag);if(cls)el.className=cls;return el;};
 const card=(id,title,...children)=>{const el=node('section','settingsCard');el.id=id;const h=node('h3');h.textContent=title;el.append(h,...children.filter(Boolean));return el;};
 const fold=(id,title,...children)=>{const el=node('details','settingsFold');el.id=id;const h=node('summary');h.textContent=title;el.append(h,...children.filter(Boolean));return el;};
 const controls=node('div','settingsActions'),lightField=node('div','settingsField');
 controls.append(get('keybindButton'),get('gamepadBindButton'));
 const padStatus=get('gamepadStatus');
 lightField.append(root.querySelector('label[for="lightPreviewAmbient"]'),get('lightPreviewAmbient'));
 const identity=node('div','settingsIdentity');identity.append(root.querySelector('.appIdentity'),root.querySelector('.communityLinks'));
 const native=get('nativeUpdates');
 const update= native||card('settingsUpdate','Cập nhật',get('buildVersion'),get('updateButton'),get('updateStatus'),get('offlineButton'),get('offlineStatus'));
 if(native){
  native.classList.add('settingsCard');
  // Existing programmatic/legacy handlers remain available, not duplicate UI.
  for(const id of ['buildVersion','updateButton','updateStatus','offlineButton','offlineStatus'])get(id).hidden=true;
  const actions=node('div','settingsActions');actions.append(get('nativeCheck'),get('nativeDownload'),get('nativeApply'));
  const auto=get('nativeAuto').closest('label');auto.classList.add('settingsCheck');
  native.append(actions,auto);
  const version=node('small','muted');version.textContent='Tự kiểm tra và tải bản mới; lưu và xác nhận cài đặt khi sẵn sàng.';native.append(version);
 }
 const control=card('settingsControls','Điều khiển',controls,padStatus);
 const screen=card('settingsScreen','Màn hình',get('fullscreenButton'),get('fullscreenStatus'));
 const light=card('settingsLight','Ánh sáng',get('lightPreviewToggle'),lightField,get('lightClockStatus'),fold('settingsLightInfo','Giải thích ánh sáng',get('lightPreviewHint')));
 const saveTools=get('mobileSaveTools');saveTools.classList.add('settingsActions');
 // Capture and hide legacy controls before moving into a detached card.
 const legacySave=get('saveButton'),legacyLoad=get('loadButton');legacySave.hidden=true;legacyLoad.hidden=true;
 const saveCard=card('settingsSave','Bản lưu',saveTools,legacySave,legacyLoad,get('characterButton'));
 // Retire the entire Advanced section from player Settings. Preserve
 // the legacy nodes only for existing runtime/diagnostic references;
 // they must not appear in the scroll layout or controller focus order.
 const retired=node('div');retired.id='settingsRetiredDiagnostics';retired.hidden=true;retired.inert=true;
 retired.append(...[get('shaderPreviewDetails'),get('gameplayPerformance'),root.querySelector('.help'),get('helpButton')].filter(Boolean));
 // Only obsolete headings and the now-empty gamepad container are removed.
 for(const old of root.querySelectorAll(':scope > h3'))old.remove();
 const emptyPad=get('gamepadSettings');if(emptyPad){emptyPad.hidden=true;control.append(emptyPad);}
 root.prepend(identity,update,control,screen,light,saveCard);root.append(retired);
})();
