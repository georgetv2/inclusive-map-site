(function(){
  'use strict';
  const text=(ka,en)=>window.projectsConfig?.lang==='en'?en:ka;
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const accessLabels=()=>({entrance:text('უსაფეხურო შესასვლელი','Step-free entrance'),toilet:text('ადაპტირებული საპირფარეშო','Accessible restroom'),interpreter:text('ჟესტური ენის თარჯიმანი','Sign language interpreter'),quiet:text('მშვიდი სივრცე','Quiet space'),companion:text('თანმხლები პირის მონაწილეობა','Companion participation')});
  const stages=()=>({open:text('გუნდი იკრიბება','Team forming'),active:text('მიმდინარეობს','In progress'),completed:text('დასრულებულია','Completed'),cancelled:text('გაუქმებულია','Cancelled')});
  const values=()=>({unknown:text('დასაზუსტებელია','Unconfirmed'),yes:text('ხელმისაწვდომია','Available'),no:text('არ არის','Not available')});
  const options=(items,value)=>Object.entries(items).map(([key,label])=>`<option value="${escape(key)}" ${String(value)===key?'selected':''}>${escape(label)}</option>`).join('');
  function decorateRole(row,data={},fresh=true){
    if(row.querySelector('.cp-role-capacity'))return;
    const label=row.querySelector('[name="roles[]"]');label.value=data.label||label.value;
    label.setAttribute('aria-label',text('როლის დასახელება','Role name'));
    const fields=document.createElement('div');fields.className='cp-role-details';
    fields.innerHTML=`<label>${text('ადგილები','Spots')}<input class="cp-role-capacity" type="number" name="role_capacity[]" min="1" max="100" value="${escape(data.capacity??(fresh?1:''))}" placeholder="—" aria-label="${text('რამდენი ადამიანი გჭირდება','How many people are needed')}"></label><label>${text('მოვალეობა და საჭირო დრო','Responsibilities and time commitment')}<input name="role_description[]" maxlength="500" value="${escape(data.description||'')}" placeholder="${text('მაგ. გადაღება, 2 საათი','e.g. photography, 2 hours')}"></label>`;
    row.append(fields);
    row.querySelector('.cp-role-remove').hidden=false;
  }
  function setupForm(form,project){
    document.body.dataset.cpEditing='1';
    const meta=project?.workspace||{},list=form.querySelector('#cp-role-list'),add=form.querySelector('#cp-add-role');
    const roles=(project?.roles||[]).map(label=>(meta.roles||[]).find(r=>r.label===label)||{label,capacity:null});
    if(project){
      roles.forEach((role,index)=>{if(index)add.click();decorateRole(list.lastElementChild,role,false);});
      for(const key of ['title','summary','city','venue','starts_on','lat','lng'])if(form.elements[key])form.elements[key].value=project[key]??'';
    }
    list.querySelectorAll('.cp-role-row').forEach(row=>decorateRole(row,{},!project));
    add.addEventListener('click',()=>list.querySelectorAll('.cp-role-row').forEach(row=>decorateRole(row)));
    const fields=document.createElement('div');fields.className='cp-workspace-fields';
    fields.innerHTML=`<fieldset><legend>${text('დრო და შეხვედრა','Time and meeting')}</legend><div class="cp-form-row"><label>${text('დაწყების საათი · არასავალდებულო','Start time · optional')}<input type="time" name="pw_time" value="${escape(meta.starts_time||'')}"></label><label>${text('ხანგრძლივობა · არასავალდებულო','Duration · optional')}<input name="pw_duration" maxlength="100" value="${escape(meta.duration||'')}" placeholder="${text('მაგ. 2 საათი','e.g. 2 hours')}"></label></div><label>${text('დაკავშირება რუკის ობიექტთან','Link a place from the map')}<input type="search" class="cp-place-search" autocomplete="off" placeholder="${text('მოძებნე ობიექტი…','Search places…')}" aria-label="${text('ობიექტის ძიება','Search places')}"></label><div class="cp-place-matches" role="group" aria-label="${text('ნაპოვნი ობიექტები','Matching places')}"></div><div class="cp-linked-place" aria-live="polite"></div></fieldset>
      <fieldset><legend>${text('მონაწილეობის პირობები','Participation conditions')}</legend><p class="cp-help">${text('მიუთითე მხოლოდ ცნობილი პირობები. გაურკვეველი ინფორმაცია დატოვე დასაზუსტებლად.','Only indicate conditions you know. Leave uncertain information unconfirmed.')}</p><div class="cp-access-fields">${Object.entries(accessLabels()).map(([key,label])=>`<label>${label}<select name="pw_access_${key}">${options(values(),meta.access?.[key]||'unknown')}</select></label>`).join('')}</div><label>${text('დამატებითი ინფორმაცია · არასავალდებულო','Additional information · optional')}<textarea name="pw_access_note" maxlength="1000" rows="2" placeholder="${text('რა უნდა იცოდეს მონაწილემ წინასწარ?','What should participants know in advance?')}">${escape(meta.access_note||'')}</textarea></label></fieldset>`;
    form.querySelector('[type=submit]').before(fields);
    let linked=meta.linked_place||null,lookup=0,timer,controller;
    const search=fields.querySelector('.cp-place-search'),matches=fields.querySelector('.cp-place-matches'),chosen=fields.querySelector('.cp-linked-place');
    const showLinked=()=>{chosen.replaceChildren();if(!linked)return;const span=document.createElement('span');span.textContent=linked.title;const button=document.createElement('button');button.type='button';button.className='cp-quiet-button';button.textContent=text('მოხსნა','Unlink');button.onclick=()=>{linked=null;showLinked();};chosen.append(span,button);};showLinked();
    search.addEventListener('input',()=>{clearTimeout(timer);controller?.abort();const revision=++lookup;matches.replaceChildren();if(search.value.trim().length<2)return;
      timer=setTimeout(async()=>{controller=new AbortController();try{const response=await fetch('/projects_api.php?places=1&q='+encodeURIComponent(search.value.trim()),{signal:controller.signal,credentials:'same-origin'}),data=await response.json();if(revision!==lookup||!form.isConnected)return;matches.replaceChildren();if(!response.ok||!data.success)throw Error('lookup');for(const place of data.places||[]){const button=document.createElement('button');button.type='button';button.textContent=place.title+(place.address?' · '+place.address:'');button.onclick=()=>{linked=place;showLinked();if(!form.elements.venue.value)form.elements.venue.value=place.title;if(Number.isFinite(Number(place.lat))&&Number.isFinite(Number(place.lng))){form.elements.lat.value=place.lat;form.elements.lng.value=place.lng;}search.value='';matches.replaceChildren();};matches.append(button);}if(!matches.children.length)matches.textContent=text('ობიექტი ვერ მოიძებნა. შეგიძლია ადგილი ხელით მიუთითო.','No matching place. You can enter the venue manually.');}catch(e){if(e.name!=='AbortError'&&revision===lookup)matches.textContent=text('ძიება ვერ ჩაიტვირთა. სცადე ხელახლა.','Could not search. Please try again.');}},300);
    });
    if(project){
      const heading=document.getElementById('cp-dialog-title');heading.textContent=text('პროექტის რედაქტირება','Edit project');
      form.querySelector('[type=submit]').textContent=text('გადახედე ცვლილებებს','Review changes');
      if(project.photo_path&&!project.photo_path.includes('default-project')){const note=document.createElement('p');note.className='cp-help';note.textContent=text('არსებული ფოტო შენარჩუნდება, თუ ახალს არ აირჩევ.','The current photo is kept unless you choose another.');form.querySelector('.cp-photo-field')?.after(note);}
    }
    return ()=>({version:meta.version||0,roles:[...list.querySelectorAll('.cp-role-row')].map(row=>({label:row.querySelector('[name="roles[]"]').value.trim(),capacity:row.querySelector('.cp-role-capacity').value||null,description:row.querySelector('[name="role_description[]"]').value.trim()})),access:Object.fromEntries(Object.keys(accessLabels()).map(key=>[key,form.elements['pw_access_'+key].value])),access_note:form.elements.pw_access_note.value,starts_time:form.elements.pw_time.value,duration:form.elements.pw_duration.value,place_id:linked?.id||0});
  }
  function roleRows(p){
    return (p.roles||[]).map(label=>{const role=(p.workspace?.roles||[]).find(r=>r.label===label)||{},filled=Number(p.role_counts?.[label]||0),capacity=role.capacity,full=capacity!=null&&filled>=capacity;
      return `<div class="cp-role-slot ${full?'is-full':''}"><div><strong>${escape(label)}</strong>${role.description?`<small>${escape(role.description)}</small>`:''}</div><span>${capacity!=null?filled+' / '+capacity:text('რაოდენობა დასაზუსტებელია','Capacity unconfirmed')}${full?' · '+text('შევსებულია','Full'):''}</span></div>`;
    }).join('');
  }
  function decorateCards(projects,grid){
    for(const p of projects){const card=grid.querySelector(`[data-open="${p.id}"]`)?.closest('.cp-card');if(!card)continue;const badge=card.querySelector('.cp-status');badge.textContent=stages()[p.status]||stages().open;badge.dataset.stage=p.status;
      const roles=card.querySelector('.cp-card-roles');roles.innerHTML=(p.roles||[]).slice(0,3).map(label=>{const data=p.workspace?.roles?.find(r=>r.label===label),filled=Number(p.role_counts?.[label]||0);return `<span>${escape(label)}${data?.capacity!=null?' · '+filled+'/'+data.capacity:''}</span>`;}).join('');
    }
  }
  function enhanceDetail(p,section,ctx){
    delete document.body.dataset.cpEditing;
    const {api,detail,load,edit,userId,root}=ctx,owner=p.my_status==='owner',team=owner||p.my_status==='approved',active=['open','active'].includes(p.status),meta=p.workspace||{};
    const feedback=document.createElement('p');feedback.className='cp-workspace-feedback';feedback.setAttribute('role','status');root.prepend(feedback);
    root.querySelector('.cp-detail-header .cp-dialog-kicker').textContent=stages()[p.status]||stages().open;
    const headerMeta=root.querySelector('.cp-detail-meta');
    const authorLink=headerMeta.querySelector('.cp-detail-author-link');
    const factIcons={
      'cp-detail-location':'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
      'cp-detail-schedule':'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18M8 15h2M14 15h2"/>',
      'cp-detail-participants':'<circle cx="9" cy="8" r="3"/><path d="M3 21v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M21 21v-2a6 6 0 0 0-4-5"/>',
      'cp-detail-author':'<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a8 8 0 0 1 16 0v1"/>'
    };
    const factArt={'cp-detail-location':'meeting','cp-detail-schedule':'schedule','cp-detail-participants':'participants-v2','cp-detail-author':'author'};
    const fact=(className,label,value)=>{const cell=document.createElement('span');cell.className=className;const caption=document.createElement('small');caption.className='cp-fact-label';caption.textContent=label;const glyph=document.createElementNS('http://www.w3.org/2000/svg','svg');glyph.setAttribute('viewBox','0 0 24 24');glyph.setAttribute('aria-hidden','true');glyph.classList.add('cp-fact-icon');glyph.innerHTML=factIcons[className]||'';caption.prepend(glyph);const content=document.createElement('strong');content.className='cp-fact-value';content.textContent=value;content.title=value;cell.append(caption,content);const art=document.createElement('img');art.className='cp-fact-art';art.src='/images/project-facts/'+factArt[className]+'.webp';art.alt='';art.width=76;art.height=76;art.decoding='async';cell.prepend(art);return cell;};
    const locationFact=fact('cp-detail-location',text('შეხვედრის ადგილი','Meeting point'),[p.city,p.venue].filter(Boolean).join(' · '));
    const scheduleFact=fact('cp-detail-schedule',text('თარიღი და დრო','Date and time'),[p.starts_on,[meta.starts_time,meta.duration].filter(Boolean).join(' · ')].filter(Boolean).join('\n')||text('დასაზუსტებელია','To be confirmed'));
    const capacities=(p.roles||[]).map(label=>(meta.roles||[]).find(role=>role.label===label)?.capacity);
    const totalNeeded=capacities.reduce((total,value)=>total+(Number(value)>0?Number(value):0),0);
    const completeCapacity=capacities.length>0&&capacities.every(value=>Number(value)>0);
    const participantsFact=fact('cp-detail-participants',text('საჭირო მონაწილეები','Participants needed'),completeCapacity?totalNeeded+' '+text('მონაწილე','participants'):totalNeeded?text('მინიმუმ ','At least ')+totalNeeded+' '+text('მონაწილე','participants'):text('დასაზუსტებელია','To be confirmed'));
    const authorFact=fact('cp-detail-author',text('ავტორი','Author'),'');
    if(authorLink)authorFact.lastElementChild.replaceWith(authorLink);
    headerMeta.replaceChildren(locationFact,scheduleFact,participantsFact,authorFact);
    const run=async(button,body,tab=section)=>{button.disabled=true;feedback.textContent=text('ინახება…','Saving…');try{await api({id:p.id,...body});await detail(p.id,tab);await load();if(window.parent!==window)parent.postMessage('community-projects-refresh',location.origin);}catch(error){feedback.textContent=error.message;button.disabled=false;}};
    const confirmRun=(button,body)=>{if(button.dataset.confirmed!=='1'){button.dataset.confirmed='1';button.textContent=text('დადასტურება','Confirm');setTimeout(()=>{if(button.isConnected){delete button.dataset.confirmed;button.textContent=button.dataset.label;}},6000);return;}run(button,body);};
    const management=()=>`<details class="cp-project-management"><summary>${text('პროექტის მართვა','Manage project')}</summary><div class="cp-management-actions"><button type="button" class="cp-button cp-button-light" data-pw-edit>${text('რედაქტირება','Edit details')}</button><button type="button" class="cp-button cp-button-light" data-pw-recruit>${meta.recruitment===false?text('განაცხადების მიღების გახსნა','Open applications'):text('განაცხადების მიღების შეჩერება','Pause applications')}</button>${p.status==='open'?`<button type="button" class="cp-button cp-button-dark" data-pw-start>${text('პროექტის დაწყება','Start project')}</button>`:''}</div><details class="cp-cancel-project"><summary>${text('პროექტის გაუქმება','Cancel project')}</summary><form data-pw-cancel class="cp-form"><label>${text('გაუქმების მიზეზი','Reason for cancellation')}<textarea name="reason" minlength="10" maxlength="1000" required></textarea></label><p class="cp-help">${text('მონაწილეები მიიღებენ შეტყობინებას. პროექტის ისტორია შენარჩუნდება.','Participants will be notified. Project history will be preserved.')}</p><button type="submit" class="cp-button cp-button-danger">${text('გააუქმე პროექტი','Cancel project')}</button></form></details></details>`;
      const join=root.querySelector('#cp-join-form');if(join){if(meta.recruitment===false){join.outerHTML=`<p class="cp-inline-note">${text('ამ ეტაპზე ახალი განაცხადები აღარ მიიღება.','Applications are currently closed.')}</p>`;}else{for(const option of join.elements.role.options){const capacity=meta.roles?.find(r=>r.label===option.value)?.capacity;if(capacity!=null&&Number(p.role_counts?.[option.value]||0)>=capacity){option.disabled=true;option.textContent+=' · '+text('შევსებულია','Full');}}const available=[...join.elements.role.options].find(o=>!o.disabled);if(available)join.elements.role.value=available.value;else{join.querySelector('[type=submit]').disabled=true;join.querySelector('[type=submit]').textContent=text('ყველა როლი შევსებულია','All roles are full');}}}
    root.classList.toggle('cp-has-join-bar',!!root.querySelector('.cp-project-join-bar'));
    if(section==='overview'){
      const side=root.querySelector('.cp-detail-side'),roleList=side?.querySelector('.cp-role-list');if(roleList)roleList.innerHTML=roleRows(p);

      if(active&&['pending','approved'].includes(p.my_status)){
        const button=document.createElement('button');button.type='button';button.className='cp-quiet-button cp-leave-project';button.dataset.label=p.my_status==='pending'?text('განაცხადის გაუქმება','Withdraw application'):text('გუნდის დატოვება','Leave team');button.textContent=button.dataset.label;button.onclick=()=>confirmRun(button,{action:'leave'});side?.querySelector('.cp-detail-panel')?.append(button);
      }
      const block=document.createElement('section');block.className='cp-detail-panel cp-access-panel';block.innerHTML=`<h3>${text('მონაწილეობის პირობები','Participation conditions')}</h3><p class="cp-help">${text('პროექტის ავტორის მიერ მითითებული ინფორმაცია.','Information provided by the project organiser.')}</p><dl>${Object.entries(accessLabels()).map(([key,label])=>`<div><dt>${label}</dt><dd data-access="${escape(meta.access?.[key]||'unknown')}">${values()[meta.access?.[key]]||values().unknown}</dd></div>`).join('')}</dl>${meta.access_note?`<p>${escape(meta.access_note)}</p>`:''}${meta.linked_place?`<a class="cp-text-link" href="/?place=${Number(meta.linked_place.id)}" target="_top">${escape(meta.linked_place.title)} · ${text('ადგილის დეტალები','Place details')} ↗</a>`:''}`;
      root.querySelector('.cp-project-story')?.after(block);
      if(owner&&active){side?.insertAdjacentHTML('afterbegin',management());root.querySelector('[data-pw-edit]').onclick=()=>edit(p);root.querySelector('[data-pw-recruit]').onclick=e=>run(e.currentTarget,{action:'recruitment',accepting:meta.recruitment===false});const start=root.querySelector('[data-pw-start]');if(start)start.onclick=e=>run(e.currentTarget,{action:'stage',status:'active'});root.querySelector('[data-pw-cancel]').onsubmit=e=>{e.preventDefault();run(e.currentTarget.querySelector('[type=submit]'),{action:'stage',status:'cancelled',reason:e.currentTarget.elements.reason.value});};
        const memberRows=[...root.querySelectorAll('.cp-members-panel .cp-member')];(p.members||[]).forEach((member,index)=>{if(!member.user_id)return;const row=memberRows[index+1];if(!row)return;const button=document.createElement('button');button.type='button';button.className='cp-quiet-button';button.dataset.label=text('მონაწილეობის დასრულება','Remove from team');button.textContent=button.dataset.label;button.onclick=()=>confirmRun(button,{action:'remove_member',user_id:member.user_id});row.append(button);});
      }
      if(p.status==='cancelled')block.insertAdjacentHTML('beforebegin',`<section class="cp-detail-panel"><h3>${text('გაუქმების მიზეზი','Reason for cancellation')}</h3><p>${escape(meta.cancel_reason||'')}</p></section>`);
      const finish=root.querySelector('#cp-finish-form');if(finish){const extra=document.createElement('div');extra.innerHTML=`<label>${text('მონაწილეთა რაოდენობა · არასავალდებულო','Number of participants · optional')}<input type="number" name="result_participants" min="0" max="100000"></label><label>${text('შედეგის ფოტო · არასავალდებულო','Result photo · optional')}<span class="imv-file-control"><input type="file" name="photo" accept="image/jpeg,image/png,image/webp"><span data-file-caption="${text('ფოტოს არჩევა','Choose photo')}">${text('ფოტოს არჩევა','Choose photo')}</span></span><small>JPG, PNG, WebP · 5 MB</small></label>`;const file=extra.querySelector('input[type=file]'), caption=extra.querySelector('[data-file-caption]');file.onchange=()=>{caption.textContent=file.files[0]?.name||caption.dataset.fileCaption;};finish.querySelector('[type=submit]').before(extra);}
      const result=root.querySelector('.cp-result-panel');
      if(result){
        if(meta.result_participants!=null)result.insertAdjacentHTML('beforeend',`<p class="cp-result-stat"><strong>${Number(meta.result_participants)}</strong> ${text('მონაწილე','participants')}</p>`);
        for(const path of meta.result_photos||[]){
          if(typeof path!=='string'||!/^(?:\/|https:\/\/images\.inclusivemap\.app\/)uploads\/project-photos\/[a-f0-9]{24}-result-[a-f0-9]{12}\.(?:webp|jpg)$/.test(path))continue;
          result.insertAdjacentHTML('beforeend',`<a href="${escape(path)}" target="_blank" rel="noopener"><img class="cp-result-photo" src="${escape(path)}" alt="${text('პროექტის შედეგი','Project result')}" loading="lazy"></a>`);
        }
      }
    }
    if(team){
      const nav=root.querySelector('.cp-detail-nav'),button=document.createElement('button');button.type='button';button.dataset.detailTab='tasks';button.setAttribute('role','tab');button.setAttribute('aria-selected',String(section==='tasks'));button.classList.toggle('active',section==='tasks');button.innerHTML='<span class="material-symbols-rounded" aria-hidden="true">task_alt</span>'+text('დავალებები','Tasks');nav?.append(button);
      if(section==='tasks'){
        const people=[{user_id:p.owner_user_id,display_name:p.owner_name},...(p.members||[])],names=new Map(people.map(member=>[String(member.user_id),member.display_name])),statuses={todo:text('გასაკეთებელი','To do'),doing:text('მიმდინარეობს','In progress'),done:text('შესრულებული','Done')};
        root.querySelector('.cp-detail-content').innerHTML=`<section class="cp-task-workspace"><h3>${text('გუნდის სამუშაო გეგმა','Team work plan')}</h3><p class="cp-help">${text('გეგმა მხოლოდ ავტორისა და გუნდის წევრებისთვის ჩანს.','Only the organiser and team members can see this plan.')}</p><div class="cp-task-list">${(p.tasks||[]).length?p.tasks.map(task=>`<article class="cp-task-row"><div><strong>${escape(task.title)}</strong><small>${escape(names.get(String(task.assignee_id))||text('პასუხისმგებელი არ არის დანიშნული','Unassigned'))}${task.due_on?' · '+escape(task.due_on):''}</small></div>${active&&(owner||String(task.assignee_id)===String(userId))?`<select data-pw-task="${Number(task.id)}" aria-label="${text('დავალების სტატუსი','Task status')}: ${escape(task.title)}">${options(statuses,task.status)}</select>`:`<span>${escape(statuses[task.status]||task.status)}</span>`}${owner&&active?`<button type="button" class="cp-quiet-button" data-pw-task-remove="${Number(task.id)}" data-label="${text('წაშლა','Remove')}">${text('წაშლა','Remove')}</button>`:''}</article>`).join(''):`<p class="cp-inline-note">${text('დავალებები ჯერ არ დამატებულა.','No tasks have been added yet.')}</p>`}</div>${owner&&active?`<form class="cp-form cp-task-form" data-pw-task-add><label>${text('ახალი დავალება','New task')}<input name="title" minlength="4" maxlength="180" required placeholder="${text('მაგ. სივრცის შეთანხმება','e.g. confirm the venue')}"></label><div class="cp-form-row"><label>${text('პასუხისმგებელი','Assigned to')}<select name="assignee_id"><option value="">${text('ჯერ არ დანიშნულა','Unassigned')}</option>${people.map(member=>`<option value="${escape(member.user_id)}">${escape(member.display_name)}</option>`).join('')}</select></label><label>${text('ვადა · არასავალდებულო','Due date · optional')}<input name="due_on" type="date"></label></div><button type="submit" class="cp-button cp-button-dark">${text('დავალების დამატება','Add task')}</button></form>`:''}</section>`;
        root.querySelector('[data-pw-task-add]')?.addEventListener('submit',e=>{e.preventDefault();run(e.currentTarget.querySelector('[type=submit]'),{action:'task_add',...Object.fromEntries(new FormData(e.currentTarget))},'tasks');});
        root.querySelectorAll('[data-pw-task]').forEach(select=>select.onchange=()=>run(select,{action:'task_status',task_id:select.dataset.pwTask,status:select.value},'tasks'));
        root.querySelectorAll('[data-pw-task-remove]').forEach(button=>button.onclick=()=>confirmRun(button,{action:'task_remove',task_id:button.dataset.pwTaskRemove}));
      }
    }
  }
  function review(root,payload,project){
    const editing=!!project;
    const meta=payload.workspace||{};
    const panel=document.createElement('details');panel.className='cp-review-conditions';panel.open=true;
    panel.innerHTML=`<summary>${text('გუნდი და მონაწილეობის პირობები','Team and participation conditions')}</summary>${roleRows({roles:payload.roles,workspace:meta,role_counts:project?.role_counts||{}})}<dl class="cp-review-access">${Object.entries(accessLabels()).map(([key,label])=>`<div><dt>${label}</dt><dd>${values()[meta.access?.[key]]||values().unknown}</dd></div>`).join('')}</dl>${meta.starts_time?`<p>${text('დაწყება','Start')}: ${escape(meta.starts_time)}${meta.duration?' · '+escape(meta.duration):''}</p>`:''}${meta.access_note?`<p>${escape(meta.access_note)}</p>`:''}`;
    root.querySelector('.cp-review-card')?.after(panel);
    if(editing){root.querySelector('h2').textContent=text('გადახედე ცვლილებებს','Review changes');root.querySelector('#cp-review-publish').textContent=text('ცვლილებების შენახვა','Save changes');root.querySelector('h2+p').textContent=text('შეამოწმე დეტალები. ცვლილებების შესახებ გუნდის წევრები მიიღებენ შეტყობინებას.','Check the details. Team members will be notified of the changes.');}
  }
  function syncTheme(){try{document.body.classList.toggle('cp-dark',parent.document.body.classList.contains('dark-theme'));document.body.classList.toggle('cp-touch',parent.innerWidth<=768);}catch(_){}}
  syncTheme();try{if(parent!==window){new MutationObserver(syncTheme).observe(parent.document.body,{attributes:true,attributeFilter:['class']});parent.addEventListener('resize',syncTheme,{passive:true});}}catch(_){}
  window.ProjectWorkspace={setupForm,enhanceDetail,decorateCards,review};
})();
