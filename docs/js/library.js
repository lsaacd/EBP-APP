'use strict';
(() => {
 const $=id=>document.getElementById(id);
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
 const save=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{$('feedback').textContent='Tus cambios se conservarán durante esta sesión.';}};
 const make=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text!=null)e.textContent=text;return e;};
 function bookmark(button,saved){if(!button)return;const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.classList.add('bookmark-icon');path.setAttribute('d','M6 3.5h12v17l-6-4-6 4Z');path.setAttribute('fill',saved?'currentColor':'none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.8');path.setAttribute('stroke-linejoin','round');svg.append(path);const slot=button.querySelector('[data-fav-ico]');if(slot){slot.replaceChildren(svg);button.classList.toggle('is-active',saved);}else button.replaceChildren(svg);}
 function endVerse(){
  const block=make('aside','end-verse');
  const mark=make('div','end-verse-mark');mark.setAttribute('aria-hidden','true');
  mark.innerHTML='<span class="end-verse-rule"></span><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 1.8 14.3 9.7 22.2 12l-7.9 2.3L12 22.2 9.7 14.3 1.8 12l7.9-2.3Z"/></svg><span class="end-verse-rule"></span>';
  const quote=make('blockquote','',''),reference=make('p','verse-reference','');
  const favoritesVerse=route==='favoritos';quote.textContent=favoritesVerse?'“Alabad á Jehová, porque es bueno; Porque para siempre es su misericordia.”':'“Cantad alegres a Dios, habitantes de toda la tierra.”';reference.textContent=favoritesVerse?'SALMOS 136:1':'SALMO 100:1';
  block.setAttribute('aria-label','Versículo al final del himnario');block.append(mark,quote,reference);return block;
 }
 const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const clearBootGuard=()=>document.documentElement.classList.remove('ebp-boot-subroute','ebp-boot-reader','ebp-boot-dark','ebp-boot-sepia','ebp-boot-slate');
 const data=window.HYMNS_DB?.hymns;
 if(!Array.isArray(data)||!data.length){clearBootGuard();$('home-view').hidden=true;$('library').hidden=false;$('results').textContent='No se pudo cargar la biblioteca. Recarga la página para volver a intentar.';return;}
 const byId=new Map(data.map(h=>[h.id,h])),searchHymns=window.EBPSearch.create(data);
 const searchOptions=make('div','search-options'),fieldLabel=make('label','','Buscar en'),fieldSelect=make('select','');fieldSelect.id='search-field';fieldLabel.htmlFor=fieldSelect.id;[['all','Toda la colección'],['title','Solo títulos'],['lyrics','Solo letras'],['number','Solo números']].forEach(([v,t])=>fieldSelect.add(new Option(t,v)));searchOptions.append(fieldLabel,fieldSelect);$('advanced-filters').prepend(searchOptions);
 const searchHint=make('p','search-hint','');searchHint.id='search-hint';searchHint.hidden=true;$('advanced-filters').after(searchHint);$('search').setAttribute('aria-describedby','search-hint');$('search').spellcheck=false;
 function highlighted(node,text,query){node.replaceChildren();let at=0;for(const [start,end] of window.EBPSearch.ranges(text,query)){node.append(document.createTextNode(text.slice(at,start)),make('mark','',text.slice(start,end)));at=end;}node.append(document.createTextNode(text.slice(at)));}
 let favorites=read('ebp-favorites',[]);if(!Array.isArray(favorites))favorites=[];favorites=favorites.filter(id=>byId.has(id));
 let route='inicio',collection='hymns',indiceSection='todos',favoritesView='favorites',letter='',page=0,filtered=[],active=null,sequence=[],opener=null,desktopPlayer=null,pageFlip=null;
 let selectingFavorites=false,selectedFavorites=new Set(),lastSelectedIdx=-1,bulkPopoverMode=null;
 const isEnLang=()=>document.documentElement.lang==='en';
 const masthead=make('div','catalog-masthead'),catalogHeading=document.querySelector('.catalog-heading');catalogHeading.before(masthead);masthead.append(catalogHeading,document.querySelector('.catalog-tabs'));
 const indicePills=make('div','indice-pills');indicePills.setAttribute('role','tablist');indicePills.setAttribute('aria-label','Secciones del índice');indicePills.hidden=true;
 const INDICE_SECTIONS=[
  {id:'todos',es:'Todos',en:'All'},
  {id:'himnos',es:'Himnos',en:'Hymns'},
  {id:'estribillos',es:'Estribillos',en:'Choruses'},
  {id:'coritos',es:'Coritos',en:'Short Choruses'},
 ];
 INDICE_SECTIONS.forEach(sec=>{
  const b=make('button','indice-pill',sec.es);
  b.type='button';
  b.dataset.indiceSection=sec.id;
  b.setAttribute('role','tab');
  b.setAttribute('aria-selected',String(sec.id===indiceSection));
  b.onclick=()=>{if(indiceSection===sec.id)return;indiceSection=sec.id;page=0;letter='';render();};
  indicePills.append(b);
 });
 const favoritesBar=make('div','favorites-bar');favoritesBar.hidden=true;
 const favoriteTabs=make('div','favorites-tabs'),listsPane=make('section','favorites-lists-pane'),listsContent=make('div','favorites-lists-content');favoriteTabs.setAttribute('role','group');favoriteTabs.setAttribute('aria-label','Tu colección personal');listsPane.hidden=true;listsPane.id='favorites-lists-pane';listsPane.setAttribute('aria-label','Listas de reproducción');listsPane.append(listsContent);
 [['favorites','Favoritos','Favorites'],['lists','Listas','Playlists']].forEach(([value,labelEs,labelEn])=>{const b=make('button','',labelEs);b.type='button';b.dataset.favoritesView=value;b.dataset.labelEs=labelEs;b.dataset.labelEn=labelEn;b.onclick=()=>{favoritesView=value;if(value!=='favorites')exitFavoriteSelection(false);render();};favoriteTabs.append(b);});
 const favSelectTrigger=make('button','fav-select-trigger','');
 favSelectTrigger.type='button';
 favSelectTrigger.innerHTML='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg><span data-fav-select-lbl>Seleccionar</span>';
 favSelectTrigger.onclick=()=>enterFavoriteSelection();
 favoritesBar.append(favoriteTabs,favSelectTrigger);
 const favSelectBar=make('div','fav-select-bar');favSelectBar.hidden=true;favSelectBar.setAttribute('role','toolbar');favSelectBar.setAttribute('aria-label','Selección de favoritos');
 const favSelectAllBtn=make('button','fav-sel-edge','Seleccionar todo');favSelectAllBtn.type='button';
 const favSelectCount=make('span','fav-sel-count','0 seleccionados');favSelectCount.setAttribute('aria-live','polite');
 const favSelectDoneBtn=make('button','fav-sel-done','Listo');favSelectDoneBtn.type='button';
 favSelectBar.append(favSelectAllBtn,favSelectCount,favSelectDoneBtn);
 // Floating split Liquid Glass bottom toolbar (Inkigo/Oyelo iOS 26 parity)
 const favBulkDock=make('div','fav-bulk-dock');favBulkDock.hidden=true;favBulkDock.setAttribute('role','toolbar');favBulkDock.setAttribute('aria-label','Acciones sobre favoritos seleccionados');
 const favBulkPopover=make('div','fav-bulk-popover');favBulkPopover.hidden=true;favBulkPopover.setAttribute('role','dialog');favBulkPopover.setAttribute('aria-label','Elegir o crear lista');
 const favBulkRow=make('div','fav-bulk-row');
 const favBulkMain=make('div','fav-bulk-capsule');
 const favBulkNewBtn=make('button','fav-bulk-btn is-primary','');favBulkNewBtn.type='button';
 const favBulkSep=make('span','fav-bulk-sep');favBulkSep.setAttribute('aria-hidden','true');
 const favBulkAddBtn=make('button','fav-bulk-btn','');favBulkAddBtn.type='button';
 favBulkMain.append(favBulkNewBtn,favBulkSep,favBulkAddBtn);
 const favBulkDelBtn=make('button','fav-bulk-trash','');favBulkDelBtn.type='button';
 favBulkDelBtn.innerHTML='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m2 0v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6h12Z"/><path d="M10 11v6M14 11v6"/></svg>';
 favBulkRow.append(favBulkMain,favBulkDelBtn);
 favBulkDock.append(favBulkPopover,favBulkRow);
 document.body.append(favBulkDock);
 // High-contrast inverted Undo Snackbar (matches iOS ToastCapsule)
 const toastHost=make('div','ebp-toast-host');toastHost.setAttribute('aria-live','polite');toastHost.setAttribute('aria-atomic','true');document.body.append(toastHost);
 let toastTimer=0,toastEl=null,toastRemaining=4500,toastStart=0;
 function dismissToast(){clearTimeout(toastTimer);toastTimer=0;if(toastEl){const old=toastEl;toastEl=null;old.classList.remove('is-visible');setTimeout(()=>old.remove(),220);}}
 function showUndoToast({title:tTitle,subtitle:tSub='',undoLabel='',onUndo=null,tone='ok',duration=4500}){
  dismissToast();
  const el=make('div',`ebp-toast is-${tone}`);
  el.setAttribute('role','status');
  const icoSvg=tone==='info'
   ?'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></svg>'
   :'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.3 2.3 4.7-5"/></svg>';
  const ico=make('span','ebp-toast-ico');ico.innerHTML=icoSvg;
  const copy=make('div','ebp-toast-copy');
  copy.append(make('strong','ebp-toast-title',tTitle));
  if(tSub)copy.append(make('span','ebp-toast-sub',tSub));
  el.append(ico,copy);
  if(typeof onUndo==='function'){
   const btn=make('button','ebp-toast-undo',undoLabel||(isEnLang()?'Undo':'Deshacer'));
   btn.type='button';
   btn.onclick=()=>{const fn=onUndo;dismissToast();fn();};
   el.append(btn);
  }
  const bar=make('span','ebp-toast-bar');bar.setAttribute('aria-hidden','true');
  bar.style.animationDuration=`${duration}ms`;
  el.append(bar);
  toastHost.append(el);
  toastEl=el;
  toastRemaining=duration;
  const startTimer=()=>{toastStart=Date.now();clearTimeout(toastTimer);toastTimer=setTimeout(()=>dismissToast(),toastRemaining);bar.style.animationPlayState='running';};
  el.addEventListener('mouseenter',()=>{if(!toastTimer)return;clearTimeout(toastTimer);toastTimer=0;toastRemaining=Math.max(600,toastRemaining-(Date.now()-toastStart));bar.style.animationPlayState='paused';});
  el.addEventListener('mouseleave',()=>{if(toastEl===el)startTimer();});
  requestAnimationFrame(()=>el.classList.add('is-visible'));
  startTimer();
 }
 function closeBulkPopover(){bulkPopoverMode=null;favBulkPopover.hidden=true;favBulkPopover.replaceChildren();favBulkNewBtn.setAttribute('aria-expanded','false');favBulkAddBtn.setAttribute('aria-expanded','false');}
 function syncSelectionChrome(){
  const en=isEnLang();
  const visibleIds=filtered.map(h=>h.id);
  const selectedInView=visibleIds.filter(id=>selectedFavorites.has(id));
  const count=selectedFavorites.size;
  const allSelected=visibleIds.length>0&&selectedInView.length===visibleIds.length;
  favSelectAllBtn.textContent=allSelected?(en?'Clear':'Limpiar'):(en?'Select All':'Seleccionar todo');
  favSelectAllBtn.disabled=visibleIds.length===0;
  favSelectCount.textContent=count===0?(en?'Select hymns':'Selecciona himnos'):(en?`${count} selected`:`${count} ${count===1?'seleccionado':'seleccionados'}`);
  favSelectDoneBtn.textContent=en?'Done':'Listo';
  favBulkNewBtn.innerHTML=`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>${en?'New Playlist':'Nueva lista'}</span>`;
  favBulkAddBtn.innerHTML=`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h13M3 11h13M3 16h8M18 13v8M14 17h8"/></svg><span>${en?'Add to List':'A lista'}</span>`;
  favBulkDelBtn.setAttribute('aria-label',en?`Delete ${count} selected`:`Eliminar ${count} seleccionados`);
  favBulkDelBtn.title=en?'Delete selected':'Eliminar seleccionados';
  favBulkNewBtn.disabled=count===0;
  favBulkAddBtn.disabled=count===0;
  favBulkDelBtn.disabled=count===0;
  const showDock=selectingFavorites&&route==='favoritos'&&favoritesView==='favorites'&&$('reader').hidden;
  favBulkDock.hidden=!showDock;
  document.body.classList.toggle('has-fav-bulk-dock',showDock);
  if(!showDock)closeBulkPopover();
 }
 function enterFavoriteSelection(initialId=null){
  if(route!=='favoritos'||favoritesView!=='favorites'||!favorites.length)return;
  selectingFavorites=true;
  selectedFavorites=new Set(initialId&&favorites.includes(initialId)?[initialId]:[]);
  lastSelectedIdx=initialId?filtered.findIndex(h=>h.id===initialId):-1;
  closeBulkPopover();
  render(true);
 }
 function exitFavoriteSelection(shouldRender=true){
  if(!selectingFavorites&&!selectedFavorites.size&&favBulkDock.hidden)return;
  selectingFavorites=false;
  selectedFavorites.clear();
  lastSelectedIdx=-1;
  closeBulkPopover();
  favBulkDock.hidden=true;
  document.body.classList.remove('has-fav-bulk-dock');
  if(shouldRender)render(true);
 }
 function toggleSelectedFavorite(id,idx,shiftKey=false){
  if(shiftKey&&lastSelectedIdx>=0&&idx>=0&&idx<filtered.length){
   const start=Math.min(lastSelectedIdx,idx),end=Math.max(lastSelectedIdx,idx);
   const turnOn=!selectedFavorites.has(id);
   for(let i=start;i<=end;i++){
    const hid=filtered[i]?.id;
    if(!hid)continue;
    if(turnOn)selectedFavorites.add(hid);else selectedFavorites.delete(hid);
   }
  }else{
   if(selectedFavorites.has(id))selectedFavorites.delete(id);
   else selectedFavorites.add(id);
  }
  lastSelectedIdx=idx;
  const rowEl=$('results').querySelector(`.row[data-fav-id="${CSS.escape(id)}"]`);
  if(shiftKey||!rowEl){
   $('results').querySelectorAll('.row[data-fav-id]').forEach(r=>{
    const on=selectedFavorites.has(r.dataset.favId);
    r.classList.toggle('is-selected',on);
    r.setAttribute('aria-selected',String(on));
   });
  }else{
   const on=selectedFavorites.has(id);
   rowEl.classList.toggle('is-selected',on);
   rowEl.setAttribute('aria-selected',String(on));
  }
  if(selectedFavorites.size===0)closeBulkPopover();
  syncSelectionChrome();
 }
 function openBulkCreatePopover(){
  const en=isEnLang();
  const ids=filtered.map(h=>h.id).filter(id=>selectedFavorites.has(id));
  if(!ids.length)return;
  if(bulkPopoverMode==='create'){closeBulkPopover();return;}
  bulkPopoverMode='create';
  favBulkPopover.replaceChildren();
  favBulkPopover.hidden=false;
  favBulkNewBtn.setAttribute('aria-expanded','true');
  favBulkAddBtn.setAttribute('aria-expanded','false');
  const head=make('div','fav-pop-head');
  head.append(
   make('strong','',en?'New Playlist':'Nueva lista'),
   make('span','fav-pop-pill',en?`${ids.length} selected`:`${ids.length} ${ids.length===1?'seleccionado':'seleccionados'}`)
  );
  const form=make('form','fav-pop-form');
  const input=make('input','fav-pop-input');
  input.type='text';input.required=true;input.maxLength=70;
  input.placeholder=en?'Playlist name…':'Nombre de la lista…';
  input.setAttribute('aria-label',en?'Playlist name':'Nombre de la lista');
  const acts=make('div','fav-pop-acts');
  const cancel=make('button','fav-pop-cancel',en?'Cancel':'Cancelar');cancel.type='button';cancel.onclick=closeBulkPopover;
  const submit=make('button','fav-pop-submit',en?'Create':'Crear');submit.type='submit';
  acts.append(cancel,submit);
  form.append(input,acts);
  form.onsubmit=e=>{
   e.preventDefault();
   const name=input.value.trim();
   if(!name||!desktopPlayer?.createListWithIds)return;
   const created=desktopPlayer.createListWithIds(name,ids);
   if(!created)return;
   exitFavoriteSelection(true);
   showUndoToast({
    title:en?`Created «${created.name}»`:`Lista «${created.name}» creada`,
    subtitle:en?`${created.ids.length} ${created.ids.length===1?'hymn':'hymns'} added`:`${created.ids.length} ${created.ids.length===1?'alabanza agregada':'alabanzas agregadas'}`,
    onUndo:()=>{
     desktopPlayer.deleteListById(created.id);
     showUndoToast({title:en?'Playlist removed':'Lista deshecha',tone:'info',duration:2600});
    },
   });
  };
  favBulkPopover.append(head,form);
  requestAnimationFrame(()=>input.focus({preventScroll:true}));
 }
 function openBulkPickPopover(){
  const en=isEnLang();
  const ids=filtered.map(h=>h.id).filter(id=>selectedFavorites.has(id));
  if(!ids.length)return;
  if(bulkPopoverMode==='pick'){closeBulkPopover();return;}
  bulkPopoverMode='pick';
  favBulkPopover.replaceChildren();
  favBulkPopover.hidden=false;
  favBulkAddBtn.setAttribute('aria-expanded','true');
  favBulkNewBtn.setAttribute('aria-expanded','false');
  const head=make('div','fav-pop-head');
  head.append(
   make('strong','',en?'Add to Playlist':'Agregar a lista'),
   make('span','fav-pop-pill',en?`${ids.length} selected`:`${ids.length} ${ids.length===1?'seleccionado':'seleccionados'}`)
  );
  favBulkPopover.append(head);
  const existingLists=desktopPlayer?.getLists?.()||[];
  if(!existingLists.length){
   const empty=make('p','fav-pop-empty',en?'You have no playlists yet. Create one with the selected hymns.':'Todavía no tienes listas. Crea una nueva con los himnos seleccionados.');
   const createNow=make('button','fav-pop-submit is-full',en?'+ Create new playlist':'＋ Crear nueva lista');
   createNow.type='button';
   createNow.onclick=()=>{bulkPopoverMode=null;openBulkCreatePopover();};
   favBulkPopover.append(empty,createNow);
   return;
  }
  const listEl=make('div','fav-pop-list');
  existingLists.forEach(p=>{
   const already=ids.filter(id=>p.ids.includes(id)).length;
   const row=make('button','fav-pop-list-row');
   row.type='button';
   const meta=make('span','fav-pop-list-meta');
   const sub=already===ids.length
    ?(en?'Already in this list':'Ya están en esta lista')
    :(en?`${p.ids.length} ${p.ids.length===1?'hymn':'hymns'}`:`${p.ids.length} ${p.ids.length===1?'alabanza':'alabanzas'}`);
   meta.append(make('strong','',p.name),make('small','',sub));
   const badge=make('span','fav-pop-list-ico',already===ids.length?'✓':'＋');
   row.append(meta,badge);
   row.onclick=()=>{
    const res=desktopPlayer?.addIdsToList?.(p.id,ids);
    if(!res)return;
    exitFavoriteSelection(true);
    if(!res.addedIds.length){
     showUndoToast({
      title:en?`Already in «${res.list.name}»`:`Ya estaban en «${res.list.name}»`,
      tone:'info',
      duration:2800,
     });
     return;
    }
    showUndoToast({
     title:en?`Added to «${res.list.name}»`:`Agregado a «${res.list.name}»`,
     subtitle:en?`${res.addedIds.length} ${res.addedIds.length===1?'hymn':'hymns'}`:`${res.addedIds.length} ${res.addedIds.length===1?'alabanza':'alabanzas'}`,
     onUndo:()=>{
      desktopPlayer.setListIds(res.list.id,res.prevIds);
      showUndoToast({title:en?'Changes undone':'Cambios deshechos',tone:'info',duration:2600});
     },
    });
   };
   listEl.append(row);
  });
  favBulkPopover.append(listEl);
 }
 function handleBulkDelete(){
  const en=isEnLang();
  const idsToRemove=new Set(selectedFavorites);
  if(!idsToRemove.size)return;
  const prev=[...favorites];
  const removedCount=favorites.filter(id=>idsToRemove.has(id)).length;
  if(!removedCount)return;
  favorites=favorites.filter(id=>!idsToRemove.has(id));
  save('ebp-favorites',favorites);
  window.EBPAuth?.scheduleSync?.();
  exitFavoriteSelection(false);
  render(true);
  updateFavorite();
  desktopPlayer?.sync();
  showUndoToast({
   title:en?`Removed ${removedCount} from Favorites`:(removedCount===1?'Eliminado de Favoritos':`${removedCount} eliminados de Favoritos`),
   onUndo:()=>{
    favorites=prev.filter(id=>byId.has(id));
    save('ebp-favorites',favorites);
    window.EBPAuth?.scheduleSync?.();
    render(true);
    updateFavorite();
    desktopPlayer?.sync();
    showUndoToast({title:en?'Restored':'Restaurado',tone:'info',duration:2200});
   },
  });
 }
 favSelectAllBtn.onclick=()=>{
  const visibleIds=filtered.map(h=>h.id);
  const allOn=visibleIds.length>0&&visibleIds.every(id=>selectedFavorites.has(id));
  if(allOn)selectedFavorites.clear();
  else visibleIds.forEach(id=>selectedFavorites.add(id));
  render(true);
 };
 favSelectDoneBtn.onclick=()=>exitFavoriteSelection(true);
 favBulkNewBtn.onclick=openBulkCreatePopover;
 favBulkAddBtn.onclick=openBulkPickPopover;
 favBulkDelBtn.onclick=handleBulkDelete;
 document.addEventListener('pointerdown',e=>{
  if(bulkPopoverMode&&!favBulkPopover.contains(e.target)&&!favBulkMain.contains(e.target))closeBulkPopover();
 });
 window.addEventListener('ebp:lists-changed',()=>{if(route==='favoritos'&&favoritesView==='lists')render();});
 masthead.after(indicePills,favoritesBar,favSelectBar);$('library').append(listsPane);
 function inCollection(h){
  if(route==='favoritos')return true;
  if(route==='indice'){
   if(indiceSection==='todos')return true;
   if(indiceSection==='himnos')return !h.id.startsWith('E');
   if(indiceSection==='estribillos')return h.id.startsWith('E')&&Number(h.number)>=1&&Number(h.number)<=26;
   if(indiceSection==='coritos')return h.id.startsWith('E')&&Number(h.number)>26;
   return true;
  }
  return collection==='choruses'?h.id.startsWith('E'):!h.id.startsWith('E');
 }
 const shell=make('div','list-shell'),viewport=make('div','list-viewport');
 viewport.id='list-viewport';viewport.setAttribute('aria-label','Lista de alabanzas');
 $('results').before(shell);shell.append(viewport);viewport.append($('results'));
 shell.append($('alphabet'));
 const scrubber=make('aside','position-scroller'),firstLabel=make('span','range-start'),lastLabel=make('span','range-end'),position=make('output','scroll-position'),range=make('input','position-range');
 range.type='range';range.min='0';range.max='0';range.value='0';range.step='1';range.setAttribute('aria-label','Desplazarse por los himnos');
 position.setAttribute('aria-hidden','true');scrubber.append(firstLabel,range,lastLabel,position);shell.append(scrubber);
 document.querySelector('.pages').hidden=true;
 const header=document.querySelector('.website-header');
 const headerHeight=()=>header.getBoundingClientRect().height;
 const jumpTo=node=>window.scrollTo({top:Math.max(0,node.getBoundingClientRect().top+window.scrollY-headerHeight()-18),behavior:'instant'});
 const updateHeader=()=>{document.documentElement.style.setProperty('--header-height',`${headerHeight()}px`);syncScroll();updateReaderProgress();};
 new ResizeObserver(updateHeader).observe(header);
 function initial(h){const first=norm(h.title).replace(/^[^a-z0-9]+/,'').charAt(0).toUpperCase();return /^[A-Z]$/.test(first)?first:'#';}
 const letterBubble=make('div','index-letter-bubble');letterBubble.setAttribute('aria-hidden','true');document.body.append(letterBubble);let letterBubbleTimer=0;
 function showLetterBubble(value){if(route!=='indice'||!$('reader').hidden)return;letterBubble.textContent=value;letterBubble.classList.add('visible');clearTimeout(letterBubbleTimer);letterBubbleTimer=setTimeout(()=>letterBubble.classList.remove('visible'),750);}
 function syncScroll(){
  if(route==='inicio'||!$('reader').hidden||favoritesView==='lists'&&route==='favoritos')return;
  if(route==='indice'&&!$('alphabet').hidden){const top=Math.max(headerHeight()+15,$('alphabet').getBoundingClientRect().top),bottom=document.body.classList.contains('has-audio-player')?135:20;$('alphabet').style.setProperty('--alphabet-height',`${Math.min(640,Math.max(180,window.innerHeight-top-bottom))}px`);}
  const rows=[...$('results').querySelectorAll('.row')];if(!rows.length){position.textContent='0 / 0';range.disabled=true;return;}
  range.disabled=rows.length<2;const top=headerHeight()+18-$('results').getBoundingClientRect().top;
  let i=rows.findIndex(row=>row.offsetTop+row.offsetHeight>top+2);if(i<0)i=rows.length-1;
  if(window.scrollY>0&&window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-2)i=rows.length-1;
  if(!filtered[i])return;range.value=String(i);position.textContent=`${filtered[i].id} / ${filtered.length}`;
  range.setAttribute('aria-valuetext',`${i+1} de ${filtered.length}: ${filtered[i].title}`);
  const firstLetter=$('results').querySelector('.letter-heading'),atIndexTop=route==='indice'&&firstLetter&&firstLetter.getBoundingClientRect().top>headerHeight()+20;
  const l=atIndexTop?'#':initial(filtered[i]);$('alphabet').querySelectorAll('button').forEach(b=>{const on=b.textContent===l;b.setAttribute('aria-pressed',String(on));});
 }
 range.addEventListener('input',()=>{const row=$('results').querySelectorAll('.row')[Number(range.value)];if(row){jumpTo(row);syncScroll();}});
 let scrollFrame=0;window.addEventListener('scroll',()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;syncScroll();updateReaderProgress();});},{passive:true});
 window.addEventListener('resize',()=>{updateHeader();if(focusMode&&window.innerWidth<860)setFocusMode(false);if(!$('reader').hidden){if(autoFitWidth)applyReaderTypography();else fitHymnalTitleRow();}});
 let draggingLetters=false;
 function scrubLetters(e){const rail=$('alphabet').getBoundingClientRect();const y=Math.max(rail.top,Math.min(rail.bottom-1,e.clientY));const buttons=[...$('alphabet').querySelectorAll('button:not(:disabled)')];const target=buttons.reduce((best,b)=>Math.abs(b.getBoundingClientRect().top+b.offsetHeight/2-y)<Math.abs(best.getBoundingClientRect().top+best.offsetHeight/2-y)?b:best,buttons[0]);if(target)target.click();}
 $('alphabet').addEventListener('pointerdown',e=>{if(e.button!==0)return;draggingLetters=true;$('alphabet').setPointerCapture(e.pointerId);scrubLetters(e);});
 $('alphabet').addEventListener('pointermove',e=>{if(draggingLetters)scrubLetters(e);});
 ['pointerup','pointercancel','lostpointercapture'].forEach(event=>$('alphabet').addEventListener(event,()=>{draggingLetters=false;}));
 $('alphabet').addEventListener('click',e=>{const button=e.target.closest('button:not(:disabled)');if(button)showLetterBubble(button.textContent);});
 const minFontSize=8,maxFontSize=96,defaultFontSize=26;
 let size=Number(read('ebp-font',defaultFontSize));size=Number.isFinite(size)?Math.max(minFontSize,Math.min(maxFontSize,Math.round(size))):defaultFontSize;
 const minLeading=0.85,maxLeading=2.80,defaultLeading=1.40;
 let leading=Number(read('ebp-leading',defaultLeading));leading=Number.isFinite(leading)?Math.max(minLeading,Math.min(maxLeading,Math.round(leading*20)/20)):defaultLeading;
 const rawFontStyle=read('ebp-font-style','serif');
 let fontStyle=window.EBPCustomizeReading?.isValidFont?.(rawFontStyle)?rawFontStyle:'serif';
 let boldText=read('ebp-bold-text',false)===true;
 let customLayout=read('ebp-custom-layout',false)===true;
 const rawLs=Number(read('ebp-letter-spacing',0));
 let letterSpacing=Number.isFinite(rawLs)?Math.max(-10,Math.min(20,Math.round(rawLs))):0;
 const rawWs=Number(read('ebp-word-spacing',0));
 let wordSpacing=Number.isFinite(rawWs)?Math.max(-20,Math.min(20,Math.round(rawWs))):0;
 const rawMargin=Number(read('ebp-margin-offset',0));
 const normalizeMarginOffset=v=>{if(!Number.isFinite(v))return 0;if(v<-10)return Math.max(-10,Math.round((v/50)*10));if(v>10)return Math.min(10,Math.round((v/150)*10));return Math.round(v);};
 let marginOffset=normalizeMarginOffset(rawMargin);
 let textAlign=read('ebp-text-align','center')==='left'?'left':'center';
 let autoFitWidth=read('ebp-auto-fit-width',false)===true;
 let centerBlock=read('ebp-center-block',false)===true;
 const rawVerseNumStyle=read('ebp-verse-num-style','top');
 let verseNumberStyle=rawVerseNumStyle==='margin'?'margin':'top';
 const rawChorusStyle=read('ebp-chorus-style','match');
 let chorusStyle=(rawChorusStyle==='center'||rawChorusStyle==='margin')?rawChorusStyle:'match';
 const rawRepeatStyle=read('ebp-repeat-mark-style','slash-colon');
 let repeatMarkStyle=(rawRepeatStyle==='slashes'||rawRepeatStyle==='colons')?rawRepeatStyle:'slash-colon';
 const validPaperThemes=['ivory','sepia','slate','obsidian'];
 const isDarkPaper=id=>id==='slate'||id==='obsidian';
 const savedDarkBoot=read('ebp-dark',false)===true||read('ebp-theme',null)==='dark';
 const rawLightPaper=read('ebp-paper-light','ivory');
 let lastLightPaper=rawLightPaper==='sepia'?'sepia':'ivory';
 const rawDarkPaper=read('ebp-paper-dark','obsidian');
 let lastDarkPaper=rawDarkPaper==='slate'?'slate':'obsidian';
 const rawPaper=read('ebp-paper-theme',null);
 let paperTheme=validPaperThemes.includes(rawPaper)&&isDarkPaper(rawPaper)===savedDarkBoot?rawPaper:(savedDarkBoot?lastDarkPaper:lastLightPaper);
 if(isDarkPaper(paperTheme))lastDarkPaper=paperTheme;else lastLightPaper=paperTheme;
 let focusMode=false,focusIdleTimer=0,focusEnteredFs=false;
 let resolvedAutoFitSize=size;
 let measureCtx=null;
 function computeAutoFitPx(lines,availableW,opts={}){
  const minPx=opts.minPx??12,maxPx=opts.maxPx??(window.innerWidth>=860?48:34);
  if(!Array.isArray(lines)||!lines.length||!Number.isFinite(availableW)||availableW<120)return Math.max(minPx,Math.min(maxPx,size));
  const stack=opts.fontStack||(window.EBPCustomizeReading?.getFont?.(opts.fontStyle||fontStyle)?.stack)||"'Newsreader', Georgia, serif";
  const weight=opts.boldText?600:400;
  const letterEm=(opts.letterSpacing||0)/100;
  const wordEm=((opts.wordSpacing||0)/100)*0.42;
  const testSize=100;
  if(!measureCtx){try{measureCtx=document.createElement('canvas').getContext('2d');}catch{}}
  let maxUnitW=0;
  for(const item of lines){
   const raw=typeof item==='string'?item:item?.text||'';
   const chorus=typeof item==='object'&&Boolean(item?.chorus);
   const txt=raw.trim();
   if(!txt)continue;
   let w=0;
   if(measureCtx){
    measureCtx.font=`${chorus?'italic ':''}${weight} ${testSize}px ${stack}`;
    w=measureCtx.measureText(txt).width;
   }else{
    w=txt.length*testSize*0.56;
   }
   const charCount=Math.max(0,txt.length-1);
   const spaceCount=(txt.match(/\s+/g)||[]).length;
   w+=charCount*letterEm*testSize+spaceCount*wordEm*testSize;
   if(w>maxUnitW)maxUnitW=w;
  }
  if(maxUnitW<=0)return Math.max(minPx,Math.min(maxPx,size));
  const safety=opts.safetyPx??16;
  const exact=Math.floor(((availableW-safety)*testSize)/maxUnitW);
  return Math.max(minPx,Math.min(maxPx,exact));
 }
 function getTypographyState(){return{size,leading,fontStyle,boldText,customLayout,letterSpacing,wordSpacing,marginOffset,textAlign,autoFitWidth,centerBlock,verseNumberStyle,chorusStyle,repeatMarkStyle,paperTheme};}
 function applyTheme(dark){document.documentElement.classList.remove('ebp-boot-dark','ebp-boot-sepia','ebp-boot-slate');document.body.classList.toggle('dark',dark);document.querySelectorAll('.church-logo').forEach(img=>{img.src=dark?'/images/branding/dark_theme_webpage_ebp.svg':'/images/branding/og_ebp.svg';});const bookImg=document.querySelector('.book-cover img');if(bookImg)bookImg.src=dark?'/images/branding/hymnal-leather-cover-dark.jpg':'/images/branding/hymnal-leather-cover.jpg';$('theme').setAttribute('aria-pressed',String(dark));$('theme').setAttribute('aria-label',dark?'Activar modo claro':'Activar modo oscuro');$('theme').textContent='◐';if(dark){const ns='http://www.w3.org/2000/svg',icon=document.createElementNS(ns,'svg');icon.setAttribute('viewBox','0 0 48 48');icon.setAttribute('aria-hidden','true');icon.setAttribute('fill','currentColor');for(const d of ['M14,24A10,10,0,0,0,24,34V14A10,10,0,0,0,14,24Z','M24,2A22,22,0,1,0,46,24,21.9,21.9,0,0,0,24,2ZM6,24A18.1,18.1,0,0,1,24,6v8a10,10,0,0,1,0,20v8A18.1,18.1,0,0,1,6,24Z']){const path=document.createElementNS(ns,'path');path.setAttribute('d',d);icon.append(path);}$('theme').replaceChildren(icon);}document.documentElement.style.colorScheme=dark?'dark':'light';}
 function syncPaperThemeControls(){
  const cr=window.EBPCustomizeReading;
  const isEn=document.documentElement.lang==='en';
  const fallbackNames=isEn?{ivory:'Ivory',sepia:'Sepia',slate:'Slate',obsidian:'Obsidian'}:{ivory:'Marfil',sepia:'Sepia',slate:'Pizarra',obsidian:'Obsidiana'};
  document.querySelectorAll('#reader-quick-themes .ts-theme-chip').forEach(btn=>{
   const id=btn.dataset.quickTheme;
   const on=paperTheme===id;
   btn.classList.toggle('is-active',on);
   btn.setAttribute('aria-checked',String(on));
   const lbl=btn.querySelector('.ts-theme-lbl');
   if(lbl)lbl.textContent=cr?.getPaperThemeName?cr.getPaperThemeName(id,isEn?'en':'es'):(fallbackNames[id]||id);
  });
 }
 function applyPaperTheme(id,persist=true){
  if(!validPaperThemes.includes(id))return;
  paperTheme=id;
  const dark=isDarkPaper(id);
  if(dark)lastDarkPaper=id;else lastLightPaper=id;
  document.body.dataset.paperTheme=id;
  if($('reader'))$('reader').dataset.paperTheme=id;
  applyTheme(dark);
  syncReaderThemeIcon();
  syncPaperThemeControls();
  if(persist){
   save('ebp-paper-theme',id);
   save('ebp-dark',dark);
   save('ebp-theme',dark?'dark':'light');
   save(dark?'ebp-paper-dark':'ebp-paper-light',id);
  }
 }
 function syncReaderThemeIcon(){
  const dark=document.body.classList.contains('dark');
  const iconSvg=dark?'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>':'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  [$('reader-theme'),$('reader-focus-theme')].forEach(btn=>{
   if(!btn)return;
   btn.setAttribute('aria-label',dark?'Cambiar a modo claro':'Cambiar a modo oscuro');
   btn.title=dark?'Modo claro':'Modo oscuro';
   btn.innerHTML=iconSvg;
  });
 }
 function updateReaderProgress(){
  const bar=$('reader-progress'),fill=$('reader-progress-fill');
  if(!bar||!fill)return;
  if($('reader').hidden){bar.classList.add('is-hidden');fill.style.transform='scaleX(0)';return;}
  const maxScroll=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
  if(maxScroll<=28){bar.classList.add('is-hidden');fill.style.transform='scaleX(0)';return;}
  bar.classList.remove('is-hidden');
  const ratio=Math.max(0,Math.min(1,window.scrollY/maxScroll));
  fill.style.transform=`scaleX(${ratio.toFixed(4)})`;
 }
 function syncFocusModeLabels(){
  const isEn=document.documentElement.lang==='en';
  const btn=$('reader-focus'),bar=$('reader-focus-bar'),exitBtn=$('reader-focus-exit'),exitLbl=$('reader-focus-exit-lbl');
  if(btn){
   const lbl=focusMode?(isEn?'Exit Fullscreen':'Salir de pantalla completa'):(isEn?'Fullscreen Focus':'Pantalla completa');
   btn.setAttribute('aria-pressed',String(focusMode));
   btn.setAttribute('aria-label',lbl);
   btn.title=`${lbl} · F`;
   btn.classList.toggle('is-active',focusMode);
   const path=btn.querySelector('svg path');
   if(path)path.setAttribute('d',focusMode?'M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7':'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7');
  }
  if(bar)bar.hidden=!focusMode;
  if(exitBtn)exitBtn.setAttribute('aria-label',isEn?'Exit Fullscreen':'Salir de pantalla completa');
  if(exitLbl)exitLbl.textContent=isEn?'Exit · F':'Salir · F';
 }
 function pokeFocusBar(){
  clearTimeout(focusIdleTimer);
  if(!focusMode)return;
  document.body.classList.remove('reader-focus-idle');
  focusIdleTimer=setTimeout(()=>{
   const bar=$('reader-focus-bar');
   if(!focusMode||bar?.matches(':hover')||bar?.matches(':focus-within'))return;
   document.body.classList.add('reader-focus-idle');
  },3200);
 }
 function setFocusMode(on,opts){
  const next=Boolean(on)&&!$('reader').hidden;
  const wantFs=Boolean(opts?.requestFs);
  focusMode=next;
  clearTimeout(focusIdleTimer);
  document.body.classList.toggle('reader-focus',focusMode);
  document.body.classList.remove('reader-focus-idle');
  if(focusMode){
   closeTextSettings();setMobMenu(false);window.EBPHymnComments?.closeSheet?.();
   if(document.activeElement===$('reader-focus'))$('reader-focus').blur();
   if(wantFs&&document.fullscreenEnabled&&!document.fullscreenElement&&typeof document.documentElement.requestFullscreen==='function'){
    focusEnteredFs=true;
    void document.documentElement.requestFullscreen().catch(()=>{focusEnteredFs=false;});
   }
   pokeFocusBar();
  }else{
   if(focusEnteredFs||document.fullscreenElement===document.documentElement){
    focusEnteredFs=false;
    if(document.fullscreenElement===document.documentElement&&!document.body.classList.contains('projecting')){
     void document.exitFullscreen().catch(()=>{});
    }
   }
  }
  syncFocusModeLabels();
  if(!$('reader').hidden&&autoFitWidth)requestAnimationFrame(()=>applyReaderTypography());
 }
 document.addEventListener('fullscreenchange',()=>{
  if(focusMode&&focusEnteredFs&&!document.fullscreenElement&&!document.body.classList.contains('projecting')){
   focusEnteredFs=false;
   setFocusMode(false);
  }
 });
 applyPaperTheme(paperTheme,false);
 syncFocusModeLabels();
 new MutationObserver(syncReaderThemeIcon).observe(document.body,{attributes:true,attributeFilter:['class']});
 $('theme').onclick=()=>{const dark=!document.body.classList.contains('dark');applyPaperTheme(dark?lastDarkPaper:lastLightPaper,true);emitTypography();};
 const chipBar=make('div','chips-toolbar'),chipPrev=make('button','chips-arrow','‹'),chipNext=make('button','chips-arrow','›');
 chipPrev.setAttribute('aria-label','Ver categorías anteriores');chipNext.setAttribute('aria-label','Ver más categorías');
 $('category-chips').before(chipBar);chipBar.append(chipPrev,$('category-chips'),chipNext);
 chipPrev.onclick=()=>$('category-chips').scrollBy({left:-300,behavior:'smooth'});chipNext.onclick=()=>$('category-chips').scrollBy({left:300,behavior:'smooth'});
 const categoryStrip=$('category-chips');categoryStrip.tabIndex=0;categoryStrip.setAttribute('aria-label','Categorías: arrastra o usa las flechas para desplazarte');
 function updateChipArrows(){chipPrev.disabled=categoryStrip.scrollLeft<=1;chipNext.disabled=categoryStrip.scrollLeft+categoryStrip.clientWidth>=categoryStrip.scrollWidth-1;}
 categoryStrip.addEventListener('scroll',updateChipArrows,{passive:true});new ResizeObserver(updateChipArrows).observe(categoryStrip);
 let chipDrag=null,suppressChipClick=false;
 categoryStrip.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;chipDrag={id:e.pointerId,start:e.clientX,scroll:categoryStrip.scrollLeft,moved:false};suppressChipClick=false;});
 categoryStrip.addEventListener('pointermove',e=>{if(!chipDrag||e.pointerId!==chipDrag.id)return;const delta=e.clientX-chipDrag.start;if(!chipDrag.moved&&Math.abs(delta)>6){chipDrag.moved=true;categoryStrip.setPointerCapture(e.pointerId);categoryStrip.classList.add('is-dragging');}if(chipDrag.moved){e.preventDefault();categoryStrip.scrollLeft=chipDrag.scroll-delta;}});
 function finishChipDrag(){if(!chipDrag)return;suppressChipClick=chipDrag.moved;chipDrag=null;categoryStrip.classList.remove('is-dragging');}
 categoryStrip.addEventListener('pointerup',finishChipDrag);categoryStrip.addEventListener('pointercancel',finishChipDrag);categoryStrip.addEventListener('lostpointercapture',finishChipDrag);categoryStrip.addEventListener('pointerleave',()=>{if(chipDrag&&!chipDrag.moved)chipDrag=null;});
 categoryStrip.addEventListener('click',e=>{if(suppressChipClick){e.preventDefault();e.stopImmediatePropagation();suppressChipClick=false;}},true);
 categoryStrip.addEventListener('keydown',e=>{if(e.target!==categoryStrip)return;if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();if(e.key==='Home'||e.key==='End')categoryStrip.scrollTo({left:e.key==='Home'?0:categoryStrip.scrollWidth,behavior:'smooth'});else categoryStrip.scrollBy({left:e.key==='ArrowLeft'?-250:250,behavior:'smooth'});}});
 function updateFavorite(){const on=favorites.includes(active);bookmark($('favorite'),on);$('favorite').setAttribute('aria-pressed',String(on));$('favorite').setAttribute('aria-label',on?'Quitar marcador':'Guardar marcador');$('favorite-count').textContent=favorites.length?String(favorites.length):'';syncMobileMenu();}
 function toggle(id,opts={}){
  const existed=favorites.includes(id);
  const prev=[...favorites];
  favorites=existed?favorites.filter(x=>x!==id):[...favorites,id];
  save('ebp-favorites',favorites);
  window.EBPAuth?.scheduleSync?.();
  render(true);
  updateFavorite();
  if(existed&&opts.undoToast){
   const en=isEnLang();
   const h=byId.get(id);
   const sub=h?`${h.id.startsWith('E')?`E${h.number}`:`#${h.number}`} · ${h.title}`:'';
   showUndoToast({
    title:en?'Removed from Favorites':'Eliminado de Favoritos',
    subtitle:sub,
    onUndo:()=>{
     favorites=prev.filter(x=>byId.has(x));
     save('ebp-favorites',favorites);
     window.EBPAuth?.scheduleSync?.();
     render(true);
     updateFavorite();
     desktopPlayer?.sync();
     showUndoToast({title:en?'Restored':'Restaurado',tone:'info',duration:2200});
    },
   });
  }
 }
 window.addEventListener('ebp:sync-updated',()=>{const next=read('ebp-favorites',[]);favorites=Array.isArray(next)?next.filter(id=>byId.has(id)):[];if(selectingFavorites){selectedFavorites=new Set([...selectedFavorites].filter(id=>favorites.includes(id)));if(!favorites.length)exitFavoriteSelection(false);}render(true);updateFavorite();});
 function chips(){
  const source=data.filter(h=>(route!=='favoritos'||favorites.includes(h.id))&&inCollection(h));
  const available=[...new Set(source.flatMap(h=>h.categories))].sort((a,b)=>a.localeCompare(b,'es'));
  const previous=$('category').value;if(previous&&!available.includes(previous))$('category').value='';
  const selected=$('category').value,scroll=$('category-chips').scrollLeft;
  $('category').replaceChildren(new Option('Todas las categorías',''));available.forEach(c=>$('category').add(new Option(c,c)));$('category').value=selected;
  $('category-chips').replaceChildren();['',...available].forEach(c=>{const b=make('button','',c||'Todos');b.setAttribute('aria-pressed',String(selected===c));b.onclick=()=>{$('category').value=c;page=0;chips();render();};$('category-chips').append(b);});
  $('category-chips').scrollLeft=scroll;requestAnimationFrame(updateChipArrows);
 }
 function render(preserve=false){
  const previousScroll=window.scrollY;
  const en=isEnLang();
  const isFavorites=route==='favoritos',isLists=isFavorites&&favoritesView==='lists';
  if((!isFavorites||isLists||!favorites.length)&&selectingFavorites){selectingFavorites=false;selectedFavorites.clear();lastSelectedIdx=-1;closeBulkPopover();favBulkDock.hidden=true;document.body.classList.remove('has-fav-bulk-dock');}
  $('library').classList.toggle('favorites-view',isFavorites);$('library').classList.toggle('lists-view',isLists);$('library').classList.toggle('index-view',route==='indice');$('library').classList.toggle('is-selecting-favorites',selectingFavorites);
  indicePills.hidden=route!=='indice';
  if(route==='indice'){
   indicePills.querySelectorAll('.indice-pill').forEach(b=>{
    const sec=INDICE_SECTIONS.find(s=>s.id===b.dataset.indiceSection);
    const on=b.dataset.indiceSection===indiceSection;
    if(sec)b.textContent=en?sec.en:sec.es;
    b.classList.toggle('is-active',on);
    b.setAttribute('aria-selected',String(on));
   });
  }
  favoritesBar.hidden=!isFavorites||selectingFavorites;
  favSelectBar.hidden=!(isFavorites&&!isLists&&selectingFavorites);
  favSelectTrigger.hidden=isLists||favorites.length===0;
  const selLbl=favSelectTrigger.querySelector('[data-fav-select-lbl]');
  if(selLbl)selLbl.textContent=en?'Select':'Seleccionar';
  listsPane.hidden=!isLists;document.querySelector('.catalog-tabs').hidden=isFavorites;chipBar.hidden=isFavorites||route==='indice';
  favoriteTabs.querySelectorAll('button').forEach(b=>{
   b.textContent=en?(b.dataset.labelEn||b.textContent):(b.dataset.labelEs||b.textContent);
   b.setAttribute('aria-pressed',String(b.dataset.favoritesView===favoritesView));
  });
  if(isFavorites){
   let listCount=0;try{const raw=JSON.parse(localStorage.getItem('ebp-lists')||'[]');if(Array.isArray(raw))listCount=raw.length;}catch{}
   $('catalog-title').textContent=isLists?(en?'Playlists':'Listas'):(en?'Favorites':'Favoritos');
   $('catalog-description').textContent=isLists?(listCount?(en?`${listCount} ${listCount===1?'playlist':'playlists'}`:`${listCount} ${listCount===1?'lista':'listas'}`):(en?'Organize your hymns into playlists.':'Organiza tus alabanzas en listas.')):(en?`${favorites.length} ${favorites.length===1?'saved hymn':'saved hymns'}`:`${favorites.length} ${favorites.length===1?'alabanza guardada':'alabanzas guardadas'}`);
   if($('reader').hidden)document.title=`${$('catalog-title').textContent} — El Buen Pastor`;
  }
  if(isLists){desktopPlayer?.mountLists(listsContent);if(!listsPane.querySelector('.end-verse'))listsPane.append(endVerse());updateFavorite();syncSelectionChrome();return;}
  let source=data.filter(h=>(!isFavorites||favorites.includes(h.id))&&inCollection(h));
  const rawQuery=$('search').value.trim(),q=window.EBPSearch.normalize(rawQuery),matches=searchHymns(rawQuery,{field:fieldSelect.value}),allowed=new Set(source.filter(h=>(!$('category').value||h.categories.includes($('category').value))&&(!$('audio-only').checked||h.hasAudio)).map(h=>h.id)),details=new Map(matches.map(m=>[m.hymn.id,m]));filtered=matches.filter(m=>allowed.has(m.hymn.id)).map(m=>m.hymn);
  if(!q&&route==='indice')filtered.sort((a,b)=>norm(a.title).replace(/^[^a-z0-9]+/,'').localeCompare(norm(b.title).replace(/^[^a-z0-9]+/,''),'es'));
  else if(!q)filtered.sort((a,b)=>Number(a.id.startsWith('E'))-Number(b.id.startsWith('E'))||a.number-b.number);
  const indiceHeadingMap={
   todos:en?'Alphabetical General Index':'Índice alfabético general',
   himnos:en?'Alphabetical Index of Hymns':'Índice alfabético de himnos',
   estribillos:en?'Alphabetical Index of Refrain Choruses':'Índice alfabético de estribillos',
   coritos:en?'Alphabetical Index of Short Choruses':'Índice alfabético de coritos',
  };
  const activeIndiceHeading=indiceHeadingMap[indiceSection]||indiceHeadingMap.todos;
  $('alphabet').hidden=route!=='indice'||!!q;$('alphabet').replaceChildren();
  if(route==='indice'&&!q){
   const available=new Set(filtered.map(initial));
   ['#',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].forEach(l=>{const b=make('button','',l);b.disabled=l!=='#'&&!available.has(l);b.setAttribute('aria-label',l==='#'?'Volver al título del índice':`Ir a la letra ${l}`);if(l==='#'){b.setAttribute('aria-controls','index-section-title');b.title=activeIndiceHeading;}b.onclick=()=>{const heading=l==='#'?$('results').querySelector('.index-section-title'):[...$('results').querySelectorAll('.letter-heading')].find(e=>e.textContent===l);if(heading){jumpTo(heading);if(l==='#')heading.focus({preventScroll:true});syncScroll();}};$('alphabet').append(b);});
  }
  page=Math.max(0,Math.min(page,Math.ceil(filtered.length/35)-1));
  $('count').textContent=`${filtered.length} ${filtered.length===1?'alabanza':'alabanzas'}`;
  searchHint.textContent=q?(filtered.length?'Resultados ordenados por relevancia: número y título primero, después la letra.':'No hay coincidencias con los filtros actuales. Prueba menos palabras o busca en todo el himnario.'):'Escribe un número, un título o una frase. No necesitas poner acentos.';
  searchHint.hidden=!q;
  document.querySelectorAll('[data-collection]').forEach(b=>b.setAttribute('aria-pressed',String(route!=='indice'&&collection===b.dataset.collection)));
  $('results').replaceChildren();
  if(route==='indice'){const indexTitle=make('h2','index-section-title',activeIndiceHeading);indexTitle.id='index-section-title';indexTitle.tabIndex=-1;$('results').append(indexTitle);$('alphabet').setAttribute('aria-label',activeIndiceHeading);}
  if(!filtered.length)$('results').append(make('p','empty',route==='favoritos'&&!favorites.length?'Tu colección empieza con una alabanza. Guarda tus himnos con el marcador y encuéntralos aquí.':'No encontramos alabanzas con estos filtros. Prueba otro título, número o frase.'));
  shell.classList.toggle('index-layout',route==='indice'&&!q);scrubber.hidden=(route==='indice'&&!q)||filtered.length<2;
  let lastLetter='';filtered.forEach((h,rowIdx)=>{
   const first=initial(h);if(route==='indice'&&!q&&first!==lastLetter){$('results').append(make('h2','letter-heading',first));lastLetter=first;}
   const isSel=selectingFavorites&&selectedFavorites.has(h.id);
   const row=make('div',`row${selectingFavorites?' is-selecting':''}${isSel?' is-selected':''}`);
   if(isFavorites)row.dataset.favId=h.id;
   if(selectingFavorites)row.setAttribute('aria-selected',String(isSel));
   if(selectingFavorites){
    const checkBtn=make('button','fav-check-btn');
    checkBtn.type='button';
    checkBtn.setAttribute('aria-label',`${isSel?(en?'Deselect':'Quitar selección'):(en?'Select':'Seleccionar')} ${h.title}`);
    checkBtn.innerHTML='<span class="fav-check-circle" aria-hidden="true"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 9.8 17 19 7.5"/></svg></span>';
    checkBtn.onclick=e=>{e.stopPropagation();toggleSelectedFavorite(h.id,rowIdx,e.shiftKey);};
    row.append(checkBtn);
   }
   const numText=route==='indice'?(indiceSection==='todos'?h.id:String(h.number)):h.id;
   const open=make('a','open-hymn');open.href=`/himnos/${encodeURIComponent(h.id)}`;open.dataset.id=h.id;open.setAttribute('aria-label',`Leer ${h.id}: ${h.title}`);open.append(make('span','num',numText));
   const info=make('span','info');info.append(make('span','title',h.title),make('span','preview',h.categories.join(' · ')||(h.id.startsWith('E')?'Estribillo':'Himno')));open.append(info);
   if(q){const detail=details.get(h.id);highlighted(info.querySelector('.title'),h.title,rawQuery);info.append(make('span','match-kind',detail.kind));if(detail.snippet){const excerpt=make('span','match-snippet');highlighted(excerpt,detail.snippet,rawQuery);info.append(excerpt);}}
   if(h.hasAudio){const badge=make('span','has-audio','♪');badge.setAttribute('aria-label','Audio disponible');open.append(badge);}
   open.onclick=e=>{
    if(selectingFavorites){e.preventDefault();toggleSelectedFavorite(h.id,rowIdx,e.shiftKey);return;}
    if(isFavorites&&e.shiftKey){e.preventDefault();enterFavoriteSelection(h.id);return;}
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();sequence=filtered.map(x=>x.id);show(h.id,open);
   };
   const fav=make('button','fav');bookmark(fav,favorites.includes(h.id));fav.setAttribute('aria-label',`Marcador: ${h.title}`);fav.setAttribute('aria-pressed',String(favorites.includes(h.id)));fav.onclick=()=>{toggle(h.id,{undoToast:isFavorites});desktopPlayer?.sync();};
   if(h.hasAudio){const coverButton=make('button','track-cover'),coverImage=make('img','');coverButton.dataset.trackId=h.id;coverButton.setAttribute('aria-label',`Reproducir ${h.id}: ${h.title}`);coverImage.src='/images/hymn-cover.png';coverImage.alt='';coverImage.width=64;coverImage.height=64;coverImage.loading='lazy';coverButton.append(coverImage,make('span','track-play-symbol','▶'));coverButton.onclick=e=>{if(selectingFavorites){e.stopPropagation();toggleSelectedFavorite(h.id,rowIdx,e.shiftKey);return;}desktopPlayer?.playFromList(h.id,filtered.map(x=>x.id));};row.append(coverButton);}else row.append(make('span','track-cover-placeholder'));
   if(isFavorites&&!selectingFavorites){
    let holdTimer=0;
    const cancelHold=()=>{if(holdTimer){clearTimeout(holdTimer);holdTimer=0;}};
    row.addEventListener('pointerdown',e=>{
     if(e.pointerType==='mouse'||e.target.closest('button'))return;
     holdTimer=setTimeout(()=>{holdTimer=0;enterFavoriteSelection(h.id);},460);
    },{passive:true});
    row.addEventListener('pointerup',cancelHold,{passive:true});
    row.addEventListener('pointermove',cancelHold,{passive:true});
    row.addEventListener('pointercancel',cancelHold,{passive:true});
   }
   row.append(open,fav);$('results').append(row);
  });
  $('results').append(endVerse());
  range.max=String(Math.max(0,filtered.length-1));firstLabel.textContent=filtered[0]?.id||'';lastLabel.textContent=filtered.at(-1)?.id||'';
  if(preserve)window.scrollTo({top:previousScroll,behavior:'instant'});else if(previousScroll>$('library').offsetTop)jumpTo($('library'));
  updateFavorite();syncScroll();syncSelectionChrome();desktopPlayer?.sync();
 }
 const pathForRoute=r=>r==='himnos'?'/himnos':r==='indice'?'/indice':r==='favoritos'?'/favoritos':'/';
 const pathForHymn=id=>`/himnos/${encodeURIComponent(id)}`;
 const notifyRoute=()=>window.dispatchEvent(new CustomEvent('ebp:routechange',{detail:{route,path:location.pathname}}));
 function navigate(next,reset=true){
  route=['inicio','himnos','indice','favoritos'].includes(next)?next:'inicio';
  if(reset){page=0;letter='';collection='hymns';indiceSection='todos';favoritesView='favorites';exitFavoriteSelection(false);fieldSelect.value='all';$('search').value='';$('quick-search').value='';$('category').value='';$('audio-only').checked=false;$('advanced-filters').hidden=true;$('filter-toggle').setAttribute('aria-expanded','false');}
  else if(route!=='favoritos'){exitFavoriteSelection(false);}
  $('home-view').hidden=route!=='inicio';$('library').hidden=route==='inicio';clearBootGuard();
  const titles={himnos:['EL HIMNARIO','Himnos y alabanzas','Un canto para cada momento de nuestra fe.'],indice:['DE LA A A LA Z','Índice alfabético','Encuentra por su título las alabanzas de siempre.'],favoritos:['TU COLECCIÓN','Alabanzas del corazón','Tus himnos favoritos, siempre a mano en este navegador.']};
  const t=titles[route]||titles.himnos;$('section-label').textContent=t[0];$('catalog-title').textContent=t[1];$('catalog-description').textContent=t[2];
  const tabs=document.querySelector('.catalog-tabs'),hymnsTab=tabs.querySelector('[data-collection="hymns"]'),chorusesTab=tabs.querySelector('[data-collection="choruses"]'),idxTab=$('tab-indice-unified');chorusesTab.textContent='Estribillos';if(idxTab)tabs.append(hymnsTab,chorusesTab,idxTab);else tabs.append(hymnsTab,chorusesTab);
  const navActive=route==='indice'?'himnos':route;
  document.querySelectorAll('[data-page]').forEach(a=>{a.classList.toggle('active',a.dataset.page===navActive);if(a.dataset.page===navActive)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  document.title=`${route==='inicio'?'Himnario digital':t[1]} — El Buen Pastor`;chips();render();notifyRoute();
 }
 let readerReturn=null;
 if('scrollRestoration'in history)history.scrollRestoration='manual';
 function fitHymnalTitleRow(){
  const readerEl=$('reader'),rowEl=readerEl?.querySelector('.reader-title-row'),numEl=$('number'),titleEl=$('title');
  if(!readerEl||!rowEl||!numEl||!titleEl)return;
  if(!readerEl.classList.contains('is-hymnal-layout')||readerEl.hidden){
   numEl.style.fontSize='';titleEl.style.fontSize='';return;
  }
  numEl.style.fontSize='';titleEl.style.fontSize='';
  const availW=rowEl.clientWidth;
  if(availW<120)return;
  const basePx=parseFloat(getComputedStyle(titleEl).fontSize)||36;
  const minPx=14;
  if(rowEl.scrollWidth<=availW+1)return;
  let px=Math.max(minPx,Math.floor(basePx*(availW/Math.max(rowEl.scrollWidth,1))));
  numEl.style.fontSize=`${px}px`;titleEl.style.fontSize=`${px}px`;
  let guard=0;
  while(rowEl.scrollWidth>availW+1&&px>minPx&&guard++<28){
   px-=1;
   numEl.style.fontSize=`${px}px`;titleEl.style.fontSize=`${px}px`;
  }
 }
 function applyReaderTypography(){
  const readerEl=$('reader');
  const effectiveLeading=customLayout?leading:defaultLeading;
  const ratio=(effectiveLeading-minLeading)/(maxLeading-minLeading);
  const fontObj=window.EBPCustomizeReading?.getFont?.(fontStyle)||{stack:"'Newsreader', 'New York', ui-serif, Georgia, serif"};
  const activeLetterEm=customLayout?(letterSpacing/100):0;
  const activeWordEm=customLayout?((wordSpacing/100)*0.42):0;
  const activeAlign=customLayout?textAlign:'center';
  const activeVerseNumStyle=customLayout?verseNumberStyle:'top';
  const activeChorusStyle=customLayout?chorusStyle:'match';
  const activeCenterBlock=customLayout&&((textAlign==='left'&&centerBlock)||activeVerseNumStyle==='margin'||activeChorusStyle==='margin');
  const activeMargin=customLayout?Math.max(-10,Math.min(10,Math.round(marginOffset))):0;
  const isWideViewport=window.innerWidth>=768;
  const activeMaxW=isWideViewport
   ?(activeMargin<=0
     ?Math.round(740+(-activeMargin/10)*400)
     :Math.round(740-(activeMargin/10)*380))
   :Math.max(180,Math.round(window.innerWidth-2*(
     activeMargin<=0
       ?(26-((-activeMargin/10)*16))
       :(26+((Math.max(50,Math.min(Math.round(window.innerWidth*0.215),Math.floor((window.innerWidth-176)/2)))-26)*(activeMargin/10)))
   )));
  const activeCanvasW=isWideViewport
   ?(activeMargin<0?Math.max(1180,activeMaxW+180):1180)
   :window.innerWidth;
  let effectiveSize=size;
  if(autoFitWidth){
   const lyricsEl=$('lyrics');
   const stanzas=[...(lyricsEl?.querySelectorAll('.stanza')||[])];
   const lines=[];
   stanzas.forEach(st=>{
    const isChorus=st.classList.contains('chorus');
    const txt=st.querySelector('.stanza-lines')?.textContent||'';
    txt.split('\n').forEach(line=>{const t=line.trim();if(t)lines.push({text:t,chorus:isChorus});});
   });
   const readingEl=readerEl?.querySelector('.reading');
   const readingW=readingEl?.clientWidth||Math.min(window.innerWidth-48,activeCanvasW);
   const cs=readingEl?getComputedStyle(readingEl):null;
   const padH=cs?(parseFloat(cs.paddingLeft)||0)+(parseFloat(cs.paddingRight)||0):48;
   const hasNumCoro=Boolean(lyricsEl?.classList.contains('has-numbered-chorus'));
   const hasEnCoro=Boolean(lyricsEl?.classList.contains('is-en-chorus'));
   const gutterReserve=activeChorusStyle==='margin'?(hasEnCoro?(hasNumCoro?138:108):(hasNumCoro?112:92)):(activeVerseNumStyle==='margin'?48:0);
   const availW=Math.min(activeMaxW,Math.max(220,readingW-padH-gutterReserve));
   effectiveSize=computeAutoFitPx(lines,availW,{
    fontStack:fontObj.stack,
    boldText,
    letterSpacing:customLayout?letterSpacing:0,
    wordSpacing:customLayout?wordSpacing:0,
    minPx:12,
    maxPx:window.innerWidth>=860?48:34,
   });
  }
  resolvedAutoFitSize=effectiveSize;
  const sizeScale=Math.max(0.42,Math.min(1.5,effectiveSize/26));
  const stanzaGap=Math.round((4+ratio*62)*sizeScale);
  const lblGap=Math.round((1+ratio*18)*sizeScale);
  const metaGap=Math.round((6+ratio*34)*sizeScale);
  if(readerEl){
   readerEl.style.setProperty('--size',`${effectiveSize}px`);
   readerEl.style.setProperty('--leading',effectiveLeading.toFixed(2));
   readerEl.style.setProperty('--stanza-gap',`${stanzaGap}px`);
   readerEl.style.setProperty('--stanza-lbl-gap',`${lblGap}px`);
   readerEl.style.setProperty('--meta-gap',`${metaGap}px`);
   readerEl.style.setProperty('--reader-font',fontObj.stack);
   readerEl.style.setProperty('--reader-weight',boldText?'600':'400');
   readerEl.style.setProperty('--reader-title-weight',boldText?'800':'700');
   readerEl.style.setProperty('--reader-letter-spacing',activeLetterEm===0?'0px':`${activeLetterEm.toFixed(4)}em`);
   readerEl.style.setProperty('--reader-word-spacing',activeWordEm===0?'normal':`${activeWordEm.toFixed(4)}em`);
   readerEl.style.setProperty('--reader-align',activeAlign);
   readerEl.style.setProperty('--reader-max-w',`min(${activeMaxW}px, 100%)`);
   readerEl.style.setProperty('--reader-canvas-w',`min(${activeCanvasW}px, 100%)`);
  }
  const isHymnalLayout=activeVerseNumStyle==='margin';
  if(readerEl)readerEl.classList.toggle('is-hymnal-layout',isHymnalLayout);
  $('lyrics').classList.toggle('is-center-block',activeCenterBlock);
  $('lyrics').classList.toggle('is-verse-margin',isHymnalLayout);
  $('lyrics').classList.toggle('is-chorus-center',activeChorusStyle==='center');
  $('lyrics').classList.toggle('is-chorus-margin',activeChorusStyle==='margin');
  $('lyrics').style.setProperty('--size',`${effectiveSize}px`);
  $('lyrics').style.setProperty('--leading',effectiveLeading.toFixed(2));
  fitHymnalTitleRow();
  if(autoFitWidth){
   if($('reader-size-badge'))$('reader-size-badge').textContent=`Auto · ${effectiveSize} px`;
   if($('rail-font-sz'))$('rail-font-sz').textContent='Auto';
  }
  requestAnimationFrame(()=>{fitHymnalTitleRow();updateReaderProgress();});
 }
 function fillLyrics(target,h){
  target.replaceChildren();
  const formatted=window.EBPCustomizeReading?.formatRepeatMarks?window.EBPCustomizeReading.formatRepeatMarks(h.lyrics,repeatMarkStyle):h.lyrics;
  const parsed=window.EBPCustomizeReading?.parseHymnStanzas?window.EBPCustomizeReading.parseHymnStanzas(formatted):(()=>{let verse=0;const coro=/^((?:(?:\d+\s*(?:[º°ª]|er|do|ro|to|ndo|st|nd|rd|th)?\.?\s*|(?:primer[oa]?|segund[oa]|tercer[oa]?|first|second|third)\s+))?(?:coro|chorus)(?:\s*:?\s*\(\d+\)|\s+\d+)?)(?=\s*[:\n]|\s+$|$|\s+)(?:\s*:)?[ \t]*(?:\r?\n)?/i;return String(formatted||'').split(/\r?\n\s*\r?\n/).map(s=>s.trim()).filter(Boolean).map(s=>{const m=s.match(coro);return m?{chorus:true,coroOrdinal:null,label:m[1].toUpperCase(),text:s.slice(m[0].length).trim()||s}:{chorus:false,coroOrdinal:null,label:String(++verse),text:s};});})();
  let hasNumCoro=false,hasEnCoro=false;
  parsed.forEach(st=>{
   if(st.chorus){if(st.coroOrdinal)hasNumCoro=true;if(/\bCHORUS\b/.test(st.label||''))hasEnCoro=true;}
   const block=make('section',st.chorus?'stanza chorus':'stanza');
   if(st.chorus&&st.coroOrdinal)block.dataset.coroOrdinal=String(st.coroOrdinal);
   block.append(make('h3','stanza-label',st.label),make('p','stanza-lines',st.text));
   target.append(block);
  });
  target.classList.toggle('has-numbered-chorus',hasNumCoro);
  target.classList.toggle('is-en-chorus',hasEnCoro);
  applyReaderTypography();
 }
 function readingPreview(id=active){const h=byId.get(id),copy=document.querySelector('#reader .reading').cloneNode(true);copy.classList.add('flip-reading');copy.querySelector('.reader-end-nav')?.remove();copy.querySelector('.end-verse')?.remove();copy.querySelector('#feedback')?.remove();copy.querySelector('#report')?.remove();copy.querySelector('#audio-status')?.remove();copy.querySelector('#hymn-community-section')?.remove();if(id!==active){copy.querySelector('#number').textContent=String(h.number);copy.querySelector('#title').textContent=h.title;copy.querySelector('#meta').textContent=[h.author,h.reference,...h.categories].filter(Boolean).join(' · ');fillLyrics(copy.querySelector('#lyrics'),h);}for(const name of ['number','title','meta','lyrics'])copy.querySelector(`#${name}`).classList.add(`flip-${name}`);copy.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));copy.removeAttribute('id');return copy;}
 function shortHymnTag(id){const h=byId.get(id);if(!h)return '';return `${id.startsWith('E')?'Est.':'#'} ${h.number}`;}
 let mobMenuOpen=false;
 function setMobMenu(open){
  mobMenuOpen=Boolean(open);
  const menu=$('mob-tools-menu'),fab=$('mob-menu-fab'),bd=$('mob-menu-backdrop');
  if(mobMenuOpen){closeTextSettings();window.EBPHymnComments?.closeSheet?.();syncMobileMenu();}
  if(menu)menu.hidden=!mobMenuOpen;
  if(fab){fab.classList.toggle('is-open',mobMenuOpen);fab.setAttribute('aria-expanded',String(mobMenuOpen));fab.setAttribute('aria-label',mobMenuOpen?'Cerrar herramientas':'Abrir herramientas del himno');}
  if(bd)bd.classList.toggle('is-open',mobMenuOpen);
 }
 function syncMobileMenu(){
  const menu=$('mob-tools-menu');if(!menu||!active)return;
  const h=byId.get(active),hc=window.EBPHymnComments;
  const info=hc?.getSummary?.()||{likesCount:0,dislikesCount:null,commentsCount:0,myReaction:0,signedIn:false,admin:false};
  const liked=info.signedIn&&info.myReaction===1,disliked=info.signedIn&&info.myReaction===-1;
  const favOn=favorites.includes(active);
  const showAdm=info.signedIn&&info.admin&&info.dislikesCount!=null&&Number(info.dislikesCount)>0;
  const icoUp=hc?.icons?.thumbUp?hc.icons.thumbUp(liked,16):'👍';
  const icoDn=hc?.icons?.thumbDown?hc.icons.thumbDown(disliked,16):'👎';
  const icoCmt=hc?.icons?.comment?hc.icons.comment.replace('width="18" height="18"','width="16" height="16"'):'💬';
  const listenBtn=$('reader-listen'),showAudioRow=Boolean(h?.hasAudio&&listenBtn&&!listenBtn.hidden);
  const audioLabel=document.querySelector('.audio-dock')?.hidden?'Reproducir audio':'Escuchar este himno';
  const bmSvg=`<svg viewBox="0 0 24 24" width="18" height="18" fill="${favOn?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5h12v17l-6-4-6 4Z"/></svg>`;
  const listSvg='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h13M3 11h13M3 16h8M18 13v8M14 17h8"/></svg>';
  const projSvg='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3h18M4 3v13h16V3M12 16v5m-4 0 4-3 4 3"/><path d="m10 7 5 3-5 3Z"/></svg>';
  const shareSvg='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/></svg>';
  const playSvg='<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M8 5.14v14l11-7-11-7Z"/></svg>';
  const enMob=isEnLang();
  menu.innerHTML=`
   <div class="mob-menu-react" role="group" aria-label="${enMob?'Reactions and Community':'Reacciones y Comunidad'}">
    <button type="button" class="mob-menu-chip${liked?' is-active':''}" data-mob="like" aria-pressed="${liked}">${icoUp}${info.signedIn?`<span>${info.likesCount||0}</span>`:`<span>${enMob?'Like':'Me gusta'}</span>`}</button>
    <button type="button" class="mob-menu-chip${disliked?' is-active':''}" data-mob="dislike" aria-pressed="${disliked}" aria-label="${enMob?'Dislike':'No me gusta'}">${icoDn}${showAdm?`<span class="mob-admin-badge">${info.dislikesCount}</span>`:''}</button>
    <button type="button" class="mob-menu-chip" data-mob="cmt">${icoCmt}<span>${enMob?'Community':'Comunidad'}</span></button>
   </div>
   <div class="mob-menu-list">
    ${showAudioRow?`<button type="button" class="mob-menu-item is-accent" data-mob="audio"><span class="mm-ico">${playSvg}</span><span class="mm-lbl">${audioLabel}</span></button>`:''}
    <button type="button" class="mob-menu-item" data-mob="text"><span class="mm-ico" style="font-weight:700;font-size:14px">Tᴛ</span><span class="mm-lbl">${document.documentElement.lang==='en'?'Appearance':'Apariencia'}</span><span class="mm-val">${size} px</span></button>
    <button type="button" class="mob-menu-item${favOn?' is-active':''}" data-mob="fav" aria-pressed="${favOn}"><span class="mm-ico">${bmSvg}</span><span class="mm-lbl">${favOn?'Guardado en favoritos':'Guardar en favoritos'}</span></button>
    <button type="button" class="mob-menu-item" data-mob="list"><span class="mm-ico">${listSvg}</span><span class="mm-lbl">Listas de reproducción</span></button>
    <button type="button" class="mob-menu-item" data-mob="proj"><span class="mm-ico">${projSvg}</span><span class="mm-lbl">Proyector</span></button>
    <button type="button" class="mob-menu-item" data-mob="share"><span class="mm-ico">${shareSvg}</span><span class="mm-lbl">Compartir y PDF</span></button>
   </div>
  `;
 }
 if($('mob-menu-fab'))$('mob-menu-fab').onclick=()=>setMobMenu(!mobMenuOpen);
 if($('mob-menu-backdrop'))$('mob-menu-backdrop').onclick=()=>setMobMenu(false);
 document.addEventListener('click',e=>{
  const btn=e.target instanceof Element?e.target.closest('#mob-tools-menu [data-mob]'):null;if(!btn)return;
  const act=btn.dataset.mob;
  if(act==='like'){if(!window.EBPAuth?.isSignedIn?.())setMobMenu(false);$('hc-rail-like')?.click();}
  else if(act==='dislike'){if(!window.EBPAuth?.isSignedIn?.())setMobMenu(false);$('hc-rail-dislike')?.click();}
  else if(act==='cmt'){setMobMenu(false);$('hc-rail-cmt')?.click();}
  else if(act==='audio'){setMobMenu(false);$('reader-listen')?.click();}
  else if(act==='text'){setMobMenu(false);$('reader-text')?.click();}
  else if(act==='fav'){$('favorite')?.click();}
  else if(act==='list'){setMobMenu(false);$('reader-add-list')?.click();}
  else if(act==='proj'){setMobMenu(false);$('reader-project')?.click();}
  else if(act==='share'){setMobMenu(false);$('share')?.click();}
 });
 window.addEventListener('ebp:community-change',syncMobileMenu);
 window.addEventListener('ebp:audio-dock-change',syncMobileMenu);
 function show(id,trigger,fromHistory=false){
  const h=byId.get(id);if(!h)return;exitFavoriteSelection(false);pageFlip?.cancel();const wasReading=!$('reader').hidden;active=id;if(trigger)opener=trigger;
  if(!wasReading){if(fromHistory&&route==='inicio')collection=id.startsWith('E')?'choruses':'hymns';readerReturn={route:fromHistory&&route==='inicio'?'himnos':route,scroll:window.scrollY};}
  const labelText=`${id.startsWith('E')?'Estribillo':'Himno'} ${h.number}`;
  $('number').textContent=String(h.number);$('number').dataset.fullLabel=labelText;$('title').textContent=h.title;$('meta').textContent=[h.author,h.reference,...h.categories].filter(Boolean).join(' · ');
  fillLyrics($('lyrics'),h);$('feedback').textContent='';$('audio-error').hidden=true;
  const verseSlot=$('reader-end-verse-slot');if(verseSlot)verseSlot.replaceChildren(endVerse());
  if($('audio-status'))$('audio-status').textContent=h.hasAudio?'♪ Grabación disponible':'Audio por agregar';
  $('report').href=`/feedback?hymn=${encodeURIComponent(id)}&title=${encodeURIComponent(h.title)}`;
  if(!sequence.includes(id))sequence=data.filter(x=>x.id.startsWith('E')===id.startsWith('E')).map(x=>x.id);const pos=sequence.indexOf(id);
  const prevId=pos>0?sequence[pos-1]:null,nextId=pos<sequence.length-1?sequence[pos+1]:null;
  const prevH=prevId?byId.get(prevId):null,nextH=nextId?byId.get(nextId):null;
  if($('reader-stepper-cur'))$('reader-stepper-cur').textContent=labelText;
  $('prev').disabled=!prevH;$('next').disabled=!nextH;
  if($('reader-focus-prev'))$('reader-focus-prev').disabled=!prevH;
  if($('reader-focus-next'))$('reader-focus-next').disabled=!nextH;
  if($('prev-lbl'))$('prev-lbl').textContent=prevId?shortHymnTag(prevId):'';
  if($('next-lbl'))$('next-lbl').textContent=nextId?shortHymnTag(nextId):'';
  $('prev').setAttribute('aria-label',prevH?`Leer alabanza anterior: ${prevH.title}`:'No hay alabanza anterior');
  $('next').setAttribute('aria-label',nextH?`Leer alabanza siguiente: ${nextH.title}`:'No hay alabanza siguiente');
  if($('end-prev')){$('end-prev').disabled=!prevH;$('end-prev').setAttribute('aria-label',prevH?`Anterior: ${prevH.number} · ${prevH.title}`:'No hay alabanza anterior');if($('end-prev-t'))$('end-prev-t').textContent=prevH?`${prevH.number} · ${prevH.title}`:'';}
  if($('end-next')){$('end-next').disabled=!nextH;$('end-next').setAttribute('aria-label',nextH?`Siguiente: ${nextH.number} · ${nextH.title}`:'No hay alabanza siguiente');if($('end-next-t'))$('end-next-t').textContent=nextH?`${nextH.number} · ${nextH.title}`:'';}
  $('reader').hidden=false;document.body.classList.add('reading-page');clearBootGuard();
  desktopPlayer?.setReader(id,sequence);document.title=`${h.id} · ${h.title} — El Buen Pastor`;
  window.EBPHymnComments?.setHymn?.(id,h.title);
  updateFavorite();setMobMenu(false);$('reader-text-settings').hidden=true;document.body.classList.remove('reader-appearance-open');$('reader-text').setAttribute('aria-expanded','false');$('reader-text').classList.remove('is-active');
  if($('rail-font-sz'))$('rail-font-sz').textContent=autoFitWidth?'Auto':`${size}px`;
  requestAnimationFrame(()=>autoFitWidth?applyReaderTypography():fitHymnalTitleRow());
  syncReaderThemeIcon();
  const ra=$('ebp-reader-auth');if(ra&&ra.tagName==='A')ra.href=`/login?next=${encodeURIComponent(pathForHymn(id))}`;
  const nextPath=pathForHymn(id);
  if(!fromHistory&&(location.pathname!==nextPath||location.hash))history[wasReading?'replaceState':'pushState']({hymn:true},'',nextPath);
  window.scrollTo({top:0,behavior:'instant'});$('title').focus({preventScroll:true});notifyRoute();
  requestAnimationFrame(updateReaderProgress);
  window.dispatchEvent(new CustomEvent('ebp:hymnchange',{detail:{hymn:h,size,leading}}));
 }
 $('favorite').onclick=()=>{toggle(active);desktopPlayer?.sync();};$('close').onclick=()=>{pageFlip?.cancel();setFocusMode(false);setMobMenu(false);closeTextSettings();window.EBPHymnComments?.closeSheet?.();history.replaceState(null,'',pathForRoute(readerReturn?.route||'himnos'));resolveRoute();};$('close').setAttribute('aria-label','Salir de la letra y volver al catálogo');$('close').title='Salir de la letra y volver al catálogo';$('audio').onerror=()=>{$('audio-error').hidden=false;};
 $('prev').onclick=()=>pageFlip?.turn(-1);$('next').onclick=()=>pageFlip?.turn(1);if($('end-prev'))$('end-prev').onclick=()=>pageFlip?.turn(-1);if($('end-next'))$('end-next').onclick=()=>pageFlip?.turn(1);$('prev').title='Alabanza anterior · Flecha izquierda';$('next').title='Alabanza siguiente · Flecha derecha';
 function syncTypographyControls(){
  applyReaderTypography();
  const displayPx=autoFitWidth?resolvedAutoFitSize:size;
  $('reader-font-size').value=$('reader-font-pixels').value=String(displayPx);
  $('reader-font-size').setAttribute('aria-valuetext',`${displayPx} píxeles`);
  $('reader-font-size').style.setProperty('--font-progress',`${(displayPx-minFontSize)/(maxFontSize-minFontSize)*100}%`);
  $('smaller').disabled=!autoFitWidth&&size===minFontSize;$('larger').disabled=!autoFitWidth&&size===maxFontSize;
  if($('reader-autofit-btn')){$('reader-autofit-btn').setAttribute('aria-pressed',String(autoFitWidth));$('reader-autofit-btn').classList.toggle('is-active',autoFitWidth);}
  if($('reader-size-badge'))$('reader-size-badge').textContent=autoFitWidth?`Auto · ${displayPx} px`:`${size} px`;
  if($('rail-font-sz'))$('rail-font-sz').textContent=autoFitWidth?'Auto':`${size}px`;
  const leadInput=$('reader-leading');
  if(leadInput){
   leadInput.value=leading.toFixed(2);
   leadInput.setAttribute('aria-valuetext',`${leading.toFixed(2)}× interlineado`);
   leadInput.style.setProperty('--leading-progress',`${(leading-minLeading)/(maxLeading-minLeading)*100}%`);
  }
  if($('reader-leading-val'))$('reader-leading-val').textContent=`${leading.toFixed(2)}×`;
  if($('leading-smaller'))$('leading-smaller').disabled=leading<=minLeading+0.001;
  if($('leading-larger'))$('leading-larger').disabled=leading>=maxLeading-0.001;
  const cr=window.EBPCustomizeReading;
  document.querySelectorAll('#reader-quick-fonts .ts-font-tile').forEach(btn=>{
   const fId=btn.dataset.quickFont;
   const on=fontStyle===fId;
   btn.classList.toggle('is-active',on);
   btn.setAttribute('aria-checked',String(on));
   const aa=btn.querySelector('.ts-tile-aa');
   if(aa&&cr){aa.style.fontFamily=cr.getFont(fId).stack;aa.style.fontWeight=boldText?'700':'400';}
   const lbl=btn.querySelector('.ts-tile-lbl');
   if(lbl&&cr)lbl.textContent=cr.getFontName(fId);
  });
  const isEnUi=document.documentElement.lang==='en';
  if($('ts-eyebrow'))$('ts-eyebrow').textContent=isEnUi?'READING':'LECTURA';
  if($('ts-title'))$('ts-title').textContent=isEnUi?'Appearance':'Apariencia';
  if($('rail-text-lbl'))$('rail-text-lbl').textContent=isEnUi?'Appearance':'Apariencia';
  if($('reader-text'))$('reader-text').setAttribute('aria-label',isEnUi?'Appearance':'Apariencia');
  if($('reader-text-settings'))$('reader-text-settings').setAttribute('aria-label',isEnUi?'Appearance':'Apariencia');
  const custLbl=$('reader-open-customize-lbl');
  if(custLbl){
   const base=isEnUi?'Customize':'Personalizar';
   const extraFont=!['serif','palatino','rounded'].includes(fontStyle)&&cr?cr.getFontName(fontStyle):'';
   custLbl.textContent=extraFont?`${base} · ${extraFont}`:base;
  }
  if($('ts-size-lbl'))$('ts-size-lbl').textContent=isEnUi?'Size':'Tamaño';
  if($('reader-autofit-btn'))$('reader-autofit-btn').title=isEnUi?'Fit each line on 1 line':'Ajustar automáticamente para que cada verso quepa en 1 línea';
  syncPaperThemeControls();
  syncFocusModeLabels();
  syncMobileMenu();
 }
 function persistAllTypography(){
  save('ebp-font',size);
  save('ebp-leading',leading);
  save('ebp-font-style',fontStyle);
  save('ebp-bold-text',boldText);
  save('ebp-custom-layout',customLayout);
  save('ebp-letter-spacing',letterSpacing);
  save('ebp-word-spacing',wordSpacing);
  save('ebp-margin-offset',marginOffset);
  save('ebp-text-align',textAlign);
  save('ebp-auto-fit-width',autoFitWidth);
  save('ebp-center-block',centerBlock);
  save('ebp-verse-num-style',verseNumberStyle);
  save('ebp-chorus-style',chorusStyle);
  save('ebp-repeat-mark-style',repeatMarkStyle);
  save('ebp-paper-theme',paperTheme);
 }
 function emitTypography(){window.dispatchEvent(new CustomEvent('ebp:typography-change',{detail:getTypographyState()}));}
 function setFontSize(value){if(!Number.isFinite(value))return;autoFitWidth=false;size=Math.max(minFontSize,Math.min(maxFontSize,Math.round(value)));syncTypographyControls();save('ebp-font',size);save('ebp-auto-fit-width',false);emitTypography();}
 function setAutoFitWidth(on){autoFitWidth=Boolean(on);syncTypographyControls();save('ebp-auto-fit-width',autoFitWidth);emitTypography();}
 function setLeading(value){if(!Number.isFinite(value))return;leading=Math.max(minLeading,Math.min(maxLeading,Math.round(value*20)/20));if(Math.abs(leading-defaultLeading)>=0.01&&!customLayout){customLayout=true;save('ebp-custom-layout',true);}syncTypographyControls();save('ebp-leading',leading);emitTypography();}
 function setFontStyle(id){if(window.EBPCustomizeReading&&!window.EBPCustomizeReading.isValidFont(id))return;fontStyle=id;syncTypographyControls();save('ebp-font-style',fontStyle);emitTypography();}
 function setTypography(patch){
  if(!patch||typeof patch!=='object')return;
  if(patch.size!=null&&Number.isFinite(Number(patch.size)))size=Math.max(minFontSize,Math.min(maxFontSize,Math.round(Number(patch.size))));
  if(patch.leading!=null&&Number.isFinite(Number(patch.leading)))leading=Math.max(minLeading,Math.min(maxLeading,Math.round(Number(patch.leading)*20)/20));
  if(patch.fontStyle!=null&&(!window.EBPCustomizeReading||window.EBPCustomizeReading.isValidFont(patch.fontStyle)))fontStyle=patch.fontStyle;
  if(patch.boldText!=null)boldText=Boolean(patch.boldText);
  if(patch.letterSpacing!=null&&Number.isFinite(Number(patch.letterSpacing)))letterSpacing=Math.max(-10,Math.min(20,Math.round(Number(patch.letterSpacing))));
  if(patch.wordSpacing!=null&&Number.isFinite(Number(patch.wordSpacing)))wordSpacing=Math.max(-20,Math.min(20,Math.round(Number(patch.wordSpacing))));
  if(patch.marginOffset!=null&&Number.isFinite(Number(patch.marginOffset)))marginOffset=Math.max(-10,Math.min(10,Math.round(Number(patch.marginOffset))));
  if(patch.textAlign!=null){textAlign=patch.textAlign==='left'?'left':'center';if(textAlign!=='left')centerBlock=false;}
  if(patch.autoFitWidth!=null)autoFitWidth=Boolean(patch.autoFitWidth);
  if(patch.centerBlock!=null){centerBlock=Boolean(patch.centerBlock);if(centerBlock)textAlign='left';}
  if(patch.verseNumberStyle==='top'||patch.verseNumberStyle==='margin')verseNumberStyle=patch.verseNumberStyle;
  if(patch.chorusStyle==='match'||patch.chorusStyle==='center'||patch.chorusStyle==='margin')chorusStyle=patch.chorusStyle;
  const prevRepeatStyle=repeatMarkStyle;
  if(patch.repeatMarkStyle==='slash-colon'||patch.repeatMarkStyle==='slashes'||patch.repeatMarkStyle==='colons')repeatMarkStyle=patch.repeatMarkStyle;
  if(patch.customLayout!=null)customLayout=Boolean(patch.customLayout);
  if(patch.paperTheme!=null&&validPaperThemes.includes(patch.paperTheme))applyPaperTheme(patch.paperTheme,true);
  if(repeatMarkStyle!==prevRepeatStyle&&active&&byId.get(active))fillLyrics($('lyrics'),byId.get(active));
  syncTypographyControls();persistAllTypography();emitTypography();
 }
 function resetTypography(){
  const keepDark=document.body.classList.contains('dark');
  const prevRepeatStyle=repeatMarkStyle;
  size=defaultFontSize;leading=defaultLeading;fontStyle='serif';boldText=false;customLayout=false;letterSpacing=0;wordSpacing=0;marginOffset=0;textAlign='center';autoFitWidth=false;centerBlock=false;verseNumberStyle='top';chorusStyle='match';repeatMarkStyle='slash-colon';
  applyPaperTheme(keepDark?'obsidian':'ivory',true);
  if(repeatMarkStyle!==prevRepeatStyle&&active&&byId.get(active))fillLyrics($('lyrics'),byId.get(active));
  syncTypographyControls();persistAllTypography();emitTypography();
 }
 function closeTextSettings(restoreFocus=false){$('reader-text-settings').hidden=true;document.body.classList.remove('reader-appearance-open');$('reader-text').setAttribute('aria-expanded','false');$('reader-text').classList.remove('is-active');if(restoreFocus)$('reader-text').focus({preventScroll:true});}
 document.addEventListener('keydown',e=>{
  if($('reader').hidden||document.body.classList.contains('projecting')||document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.target.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))return;
  if(['+','=','-','_'].includes(e.key)){e.preventDefault();const base=autoFitWidth?resolvedAutoFitSize:size;setFontSize(base+(['+','='].includes(e.key)?1:-1));}
  else if((e.key==='f'||e.key==='F')&&window.innerWidth>=860){e.preventDefault();setFocusMode(!focusMode,{requestFs:!focusMode});}
 });
 document.addEventListener('pointermove',e=>{
  if(!focusMode||e.pointerType!=='mouse')return;
  pokeFocusBar();
 },{passive:true});
 if($('reader-focus-bar')){
  $('reader-focus-bar').addEventListener('pointerenter',()=>{clearTimeout(focusIdleTimer);document.body.classList.remove('reader-focus-idle');});
  $('reader-focus-bar').addEventListener('pointerleave',()=>pokeFocusBar());
 }
 $('smaller').title='Reducir texto · −';$('larger').title='Aumentar texto · +';
 $('smaller').onclick=()=>setFontSize((autoFitWidth?resolvedAutoFitSize:size)-1);$('larger').onclick=()=>setFontSize((autoFitWidth?resolvedAutoFitSize:size)+1);
 if($('reader-autofit-btn'))$('reader-autofit-btn').onclick=()=>setAutoFitWidth(!autoFitWidth);
 if($('leading-smaller'))$('leading-smaller').onclick=()=>setLeading(leading-0.05);
 if($('leading-larger'))$('leading-larger').onclick=()=>setLeading(leading+0.05);
 if($('reader-leading'))$('reader-leading').oninput=e=>setLeading(Number(e.target.value));
 document.querySelectorAll('#reader-quick-fonts .ts-font-tile').forEach(btn=>{btn.onclick=()=>setFontStyle(btn.dataset.quickFont);});
 document.querySelectorAll('#reader-quick-themes .ts-theme-chip').forEach(btn=>{btn.onclick=()=>{applyPaperTheme(btn.dataset.quickTheme,true);emitTypography();};});
 if($('reader-focus'))$('reader-focus').onclick=()=>setFocusMode(!focusMode,{requestFs:!focusMode});
 if($('reader-focus-exit'))$('reader-focus-exit').onclick=()=>{setFocusMode(false);$('reader-focus')?.focus({preventScroll:true});};
 if($('reader-focus-prev'))$('reader-focus-prev').onclick=()=>{pageFlip?.turn(-1);pokeFocusBar();};
 if($('reader-focus-next'))$('reader-focus-next').onclick=()=>{pageFlip?.turn(1);pokeFocusBar();};
 if($('reader-focus-theme'))$('reader-focus-theme').onclick=()=>{$('theme').click();syncReaderThemeIcon();pokeFocusBar();};
 if($('reader-open-customize'))$('reader-open-customize').onclick=()=>{setFocusMode(false);closeTextSettings();window.EBPCustomizeReading?.open?.();};
 $('reader-font-reset').onclick=()=>resetTypography();
 window.addEventListener('ebp:langchange',()=>{syncTypographyControls();syncMobileMenu();if(route==='indice'||route==='favoritos')render(true);});
 $('reader-text-close').onclick=()=>closeTextSettings(true);
 $('reader-text').onclick=(e)=>{if(!$('reader-text-settings').hidden){closeTextSettings();return;}setFocusMode(false);window.EBPHymnComments?.closeSheet?.();$('reader-text-settings').hidden=false;document.body.classList.add('reader-appearance-open');$('reader-text').setAttribute('aria-expanded','true');$('reader-text').classList.add('is-active');syncTypographyControls();if(e&&e.detail===0)$('reader-font-size').focus({preventScroll:true});else $('reader-text').blur();};$('reader-font-size').oninput=e=>setFontSize(Number(e.target.value));
 const pixels=$('reader-font-pixels');pixels.oninput=()=>{const value=pixels.valueAsNumber;if(value>=minFontSize&&value<=maxFontSize)setFontSize(value);};const commitPixels=()=>setFontSize(pixels.value.trim()?pixels.valueAsNumber:size);pixels.onchange=commitPixels;pixels.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();commitPixels();}};
 document.addEventListener('pointerdown',e=>{if(!$('reader-text-settings').hidden&&!$('reader-text-settings').contains(e.target)&&!$('reader-text').contains(e.target)&&!e.target.closest?.('[data-mob="text"]'))closeTextSettings();if(!$('advanced-filters').hidden&&!$('advanced-filters').contains(e.target)&&!$('filter-toggle').contains(e.target)){$('advanced-filters').hidden=true;$('filter-toggle').setAttribute('aria-expanded','false');}});
 $('reader-theme').onclick=()=>{$('theme').click();syncReaderThemeIcon();};
 $('reader-add-list').onclick=()=>desktopPlayer?.openLists(active);
 $('share').onclick=()=>window.EBPSharing.open(byId.get(active));
 document.querySelectorAll('[data-collection]').forEach(b=>b.onclick=()=>{collection=b.dataset.collection;letter='';page=0;$('category').value='';$('category-chips').scrollLeft=0;chips();render();});
 ['search','category','audio-only'].forEach(id=>$(id).addEventListener(id==='search'?'input':'change',()=>{page=0;letter='';chips();render();}));
 fieldSelect.onchange=()=>render();$('search').addEventListener('keydown',e=>{if(e.key==='Enter'&&filtered.length){e.preventDefault();sequence=filtered.map(h=>h.id);show(filtered[0].id,$('search'));}else if(e.key==='Escape'&&$('search').value){$('search').value='';render();}});
 $('filter-toggle').onclick=()=>{$('advanced-filters').hidden=!$('advanced-filters').hidden;$('filter-toggle').setAttribute('aria-expanded',String(!$('advanced-filters').hidden));};
 $('prev-page').onclick=()=>{page--;render();$('library').scrollIntoView();};$('next-page').onclick=()=>{page++;render();$('library').scrollIntoView();};
 $('header-search').onsubmit=e=>{e.preventDefault();const q=$('quick-search').value;if(location.pathname!=='/himnos'||location.hash)history.pushState(null,'','/himnos');navigate('himnos');$('search').value=q;$('quick-search').value=q;render();$('search').focus();};
 const mobileSearch=$('mobile-search-btn');if(mobileSearch){mobileSearch.onclick=()=>{if(location.pathname!=='/himnos'||location.hash)history.pushState(null,'','/himnos');navigate('himnos');window.scrollTo({top:0,behavior:'smooth'});setTimeout(()=>$('search')?.focus(),120);};}
 function goClean(targetPath,replace=false){
  if(location.pathname!==targetPath||location.hash)history[replace?'replaceState':'pushState'](null,'',targetPath);
  resolveRoute();
 }
 function resolveRoute(){
  const rawHash=location.hash.slice(1);
  if(rawHash==='content'){$('content').setAttribute('tabindex','-1');$('content').focus();return;}
  if(rawHash){
   if(rawHash.startsWith('himno=')){
    try{const id=decodeURIComponent(rawHash.slice(6));if(byId.has(id)){history.replaceState(null,'',pathForHymn(id));show(id,null,true);return;}}catch{}
    history.replaceState(null,'','/himnos');
   }else if(['inicio','himnos','indice','favoritos','library'].includes(rawHash)){
    const mapped=rawHash==='library'?'himnos':rawHash;
    history.replaceState(null,'',pathForRoute(mapped));
   }else if(['app-stage','novedades-v2','preguntas','descargar'].includes(rawHash)){
    history.replaceState(null,'','/');
    setFocusMode(false);
    $('reader').hidden=true;document.body.classList.remove('reading-page');
    updateReaderProgress();
    window.dispatchEvent(new CustomEvent('ebp:hymnchange',{detail:{hymn:null,size,leading}}));
    window.EBPHymnComments?.closeSheet?.();desktopPlayer?.onLeaveReader?.();
    if($('home-view').hidden||route!=='inicio')navigate('inicio',false);
    const section=$(rawHash);if(section)requestAnimationFrame(()=>window.scrollTo({top:Math.max(0,section.getBoundingClientRect().top+window.scrollY-headerHeight()-18),behavior:'smooth'}));
    return;
   }
  }
  const cleanPath=(location.pathname||'/').replace(/\/+$/,'')||'/';
  const hymnMatch=cleanPath.match(/^\/himnos\/([^/]+)$/i);
  if(hymnMatch){
   let id='';try{id=decodeURIComponent(hymnMatch[1]);}catch{}
   if(byId.has(id)){show(id,null,true);return;}
   history.replaceState(null,'','/himnos');
  }
  let target='inicio';
  if(/^\/himnos$/i.test(cleanPath))target='himnos';
  else if(/^\/indice$/i.test(cleanPath))target='indice';
  else if(/^\/favoritos$/i.test(cleanPath))target='favoritos';
  else if(/^\/index\.html$/i.test(cleanPath))history.replaceState(null,'','/');
  const canonicalPath=pathForRoute(target);
  if(location.pathname!==canonicalPath||location.hash)history.replaceState(null,'',canonicalPath);
  const returning=!$('reader').hidden;
  setFocusMode(false);
  $('reader').hidden=true;document.body.classList.remove('reading-page');
  updateReaderProgress();
  window.dispatchEvent(new CustomEvent('ebp:hymnchange',{detail:{hymn:null,size,leading}}));
  setMobMenu(false);closeTextSettings();window.EBPHymnComments?.closeSheet?.();desktopPlayer?.onLeaveReader?.();
  navigate(target,!(returning&&readerReturn?.route===target));
  window.scrollTo({top:returning&&readerReturn?.route===target?readerReturn.scroll:0,behavior:'instant'});
  if(returning){const button=[...$('results').querySelectorAll('.open-hymn')].find(b=>b.dataset.id===active);button?.focus({preventScroll:true});}
 }
 document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const a=e.target instanceof Element?e.target.closest('a[href]'):null;
  if(!a||a.target||a.hasAttribute('download'))return;
  let u;try{u=new URL(a.href,location.href);}catch{return;}
  if(u.origin!==location.origin)return;
  const p=u.pathname.replace(/\/+$/,'')||'/';
  if(!u.search&&!u.hash&&(/^\/(himnos|indice|favoritos)?$/i.test(p)||/^\/himnos\/[^/]+$/i.test(p))){
   e.preventDefault();
   goClean(p);
  }
 });
 window.EBPNav={go:p=>goClean(p)};
 window.addEventListener('popstate',resolveRoute);window.addEventListener('hashchange',resolveRoute);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&bulkPopoverMode){e.preventDefault();closeBulkPopover();}else if(e.key==='Escape'&&selectingFavorites&&!document.querySelector('dialog[open]')){e.preventDefault();exitFavoriteSelection(true);}else if(e.key==='Escape'&&mobMenuOpen&&!document.querySelector('dialog[open]')){e.preventDefault();setMobMenu(false);$('mob-menu-fab')?.focus({preventScroll:true});}else if(e.key==='Escape'&&!$('reader-text-settings').hidden&&!document.querySelector('dialog[open]')){e.preventDefault();closeTextSettings(true);}else if(e.key==='Escape'&&focusMode&&!$('reader').hidden&&!document.querySelector('dialog[open]')){e.preventDefault();setFocusMode(false);$('reader-focus')?.focus({preventScroll:true});}else if(e.key==='Escape'&&$('reader').hidden&&!$('advanced-filters').hidden){e.preventDefault();$('advanced-filters').hidden=true;$('filter-toggle').setAttribute('aria-expanded','false');$('filter-toggle').focus({preventScroll:true});}if(e.key==='/'&&$('reader').hidden&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){e.preventDefault();goClean('/himnos');$('search').focus();}});window.addEventListener('DOMContentLoaded',()=>{desktopPlayer=window.EBPAudio.create({data,onRead:id=>show(id),onFavorite:toggle,isFavorite:id=>favorites.includes(id)});window.EBPApp={playHymn:id=>{if(!desktopPlayer||!byId.get(id)?.hasAudio)return false;desktopPlayer.playFromList(id,[id]);return true;},openHymn:id=>show(id),getCurrentHymn:()=>(!$('reader').hidden&&active)?(byId.get(active)||null):null,getTypography:()=>getTypographyState(),setTypography:patch=>setTypography(patch),resetTypography:()=>resetTypography(),computeAutoFitPx:(lines,w,opts)=>computeAutoFitPx(lines,w,opts),setFocusMode:on=>setFocusMode(on),openCustomizeReading:()=>{setFocusMode(false);closeTextSettings();window.EBPCustomizeReading?.open?.();},hasAudio:id=>!!byId.get(id)?.hasAudio,isPlaying:id=>{const a=$('audio'),h=byId.get(id);return!!(a&&h&&!a.paused&&a.currentSrc&&a.currentSrc.includes(encodeURIComponent(h.audioFile)));}};pageFlip=window.EBPPageFlip.create({root:$('reader'),neighbor:direction=>sequence[sequence.indexOf(active)+direction],preview:readingPreview,onNavigate:id=>show(id)});resolveRoute();});
})();
