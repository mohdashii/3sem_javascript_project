const $ = (id) => document.getElementById(id);
const todayISO = () => new Date().toISOString().slice(0,10);
const addDays = (date, days) => { const d = new Date(date + "T12:00:00"); d.setDate(d.getDate()+days); return d.toISOString().slice(0,10); };
const prettyDate = (value) => value ? new Date(value+"T12:00:00").toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}) : "—";
const escapeHTML = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const seed = {
 books:[
  {id:"BK101",title:"The Alchemist",author:"Paulo Coelho",category:"Fiction",quantity:5},
  {id:"BK102",title:"Clean Code",author:"Robert C. Martin",category:"Technology",quantity:3},
  {id:"BK103",title:"Wings of Fire",author:"A. P. J. Abdul Kalam",category:"Biography",quantity:4},
  {id:"BK104",title:"The Silent Patient",author:"Alex Michaelides",category:"Mystery",quantity:2},
  {id:"BK105",title:"A Brief History of Time",author:"Stephen Hawking",category:"Science",quantity:3}
 ],
 students:[
  {id:"ST201",name:"Arun Kumar",phone:"9876543210",email:"arun@gmail.com",address:"Coimbatore",membershipDate:"2026-06-12"},
  {id:"ST202",name:"Priya S",phone:"9876501234",email:"priya@gmail.com",address:"Mettupalayam",membershipDate:"2026-07-03"},
  {id:"ST203",name:"Karthik R",phone:"9123456780",email:"karthik@gmail.com",address:"Erode",membershipDate:"2026-08-18"}
 ],
 transactions:[]
};
let db;
try { db = JSON.parse(localStorage.getItem("leafLoreDB")) || structuredClone(seed); } catch { db = structuredClone(seed); }
let activeFilter = "all", modalMode = "", editingId = null;
function save(){ localStorage.setItem("leafLoreDB",JSON.stringify(db)); renderAll(); }
function toast(message){ const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2400); }
function bookById(id){return db.books.find(b=>b.id===id)}
function studentById(id){return db.students.find(s=>s.id===id)}
function issuedForBook(id){return db.transactions.filter(t=>t.bookId===id&&t.status==="issued").length}
function available(book){return Math.max(0,Number(book.quantity)-issuedForBook(book.id))}
function overdue(t){return t.status==="issued"&&t.dueDate<todayISO()}
function page(name){document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id==="page-"+name));document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.page===name));$("crumb").textContent=name==="transactions"?"Issue & Return":name[0].toUpperCase()+name.slice(1);$("sidebar").classList.remove("open");renderAll();}
function activityMarkup(t){const b=bookById(t.bookId),s=studentById(t.studentId);return `<div class="activity-item"><div class="activity-symbol">${t.status==="issued"?"↗":"↩"}</div><div class="activity-copy"><strong>${escapeHTML(b?.title||"Removed book")}</strong><span>${escapeHTML(s?.name||"Unknown student")} · ${t.status==="issued"?"Book issued":"Book returned"}</span></div><span class="activity-date">${prettyDate(t.returnDate||t.issueDate)}</span></div>`}
function renderDashboard(){
 $("totalBooks").textContent=db.books.reduce((n,b)=>n+Number(b.quantity),0);
 $("totalStudents").textContent=db.students.length;
 $("issuedBooks").textContent=db.transactions.filter(t=>t.status==="issued").length;
 $("overdueBooks").textContent=db.transactions.filter(overdue).length;
 const recent=[...db.transactions].sort((a,b)=>(b.returnDate||b.issueDate).localeCompare(a.returnDate||a.issueDate)).slice(0,4);
 $("recentActivity").innerHTML=recent.length?recent.map(activityMarkup).join(""):'<div class="empty-note">No activity yet. Issue a book to get started.</div>';
 $("collectionSnapshot").innerHTML=db.books.slice(0,3).map(b=>`<div class="mini-book"><div class="book-cover">${escapeHTML(b.title[0]||"B")}</div><div><strong>${escapeHTML(b.title)}</strong><small>${escapeHTML(b.author)} · ${available(b)} available</small></div></div>`).join("")||'<div class="empty-note">No books added yet.</div>';
}
function renderBooks(){
 const q=$("bookSearch").value.toLowerCase();
 const list=db.books.filter(b=>[b.title,b.author,b.id,b.category].join(" ").toLowerCase().includes(q));
 $("bookCount").textContent=`${list.length} book record(s)`;
 $("booksTable").innerHTML=list.map(b=>{const a=available(b);return `<tr><td><div class="book-cell"><div class="book-cover">${escapeHTML(b.title[0]||"B")}</div><div><strong>${escapeHTML(b.title)}</strong><div class="muted-cell">${escapeHTML(b.author)}</div></div></div></td><td>${escapeHTML(b.id)}</td><td>${escapeHTML(b.category)}</td><td>${a} / ${b.quantity}</td><td><span class="pill ${a===0?"unavailable":""}">${a===0?"All issued":"Available"}</span></td><td><button class="action-btn" data-edit-book="${escapeHTML(b.id)}">Edit</button><button class="action-btn danger" data-delete-book="${escapeHTML(b.id)}">Delete</button></td></tr>`}).join("")||'<tr><td colspan="6" class="empty-state">No books found.</td></tr>';
}
function renderStudents(){
 const q=$("studentSearch").value.toLowerCase();
 const list=db.students.filter(s=>[s.name,s.id,s.phone,s.address,s.email].join(" ").toLowerCase().includes(q));
 $("studentCount").textContent=`${list.length} student(s)`;
 $("studentsTable").innerHTML=list.map(s=>{const count=Number(s.bookCount||0),isRent=String(s.bookOption||"").toLowerCase()==="rent",rentDate=s.bookDate||"",returnDate=isRent&&rentDate?addDays(rentDate,30):"";return `<tr><td><div class="book-cell"><div class="avatar">${escapeHTML(s.name.split(" ").map(x=>x[0]).slice(0,2).join("").toUpperCase())}</div><strong>${escapeHTML(s.name)}</strong></div></td><td>${escapeHTML(s.id)}</td><td>${escapeHTML(s.phone||"—")}</td><td>${escapeHTML(s.email)}</td><td>${escapeHTML(s.address||"—")}</td><td><span class="pill">${escapeHTML(s.bookOption||"—")}</span></td><td>${count}</td><td>${prettyDate(rentDate)}</td><td>${isRent&&returnDate?prettyDate(returnDate):"—"}</td><td><button class="action-btn" data-edit-student="${escapeHTML(s.id)}">Edit</button><button class="action-btn danger" data-delete-student="${escapeHTML(s.id)}">Delete</button></td></tr>`}).join("")||'<tr><td colspan="10" class="empty-state">No customers found.</td></tr>';
}
function renderTransactions(){
 const q=$("transactionSearch").value.toLowerCase();
 const list=[...db.transactions].filter(t=>(activeFilter==="all"||t.status===activeFilter)).filter(t=>{const b=bookById(t.bookId),s=studentById(t.studentId);return [b?.title,s?.name,t.issueDate,t.dueDate,t.status].join(" ").toLowerCase().includes(q)});
 $("transactionsTable").innerHTML=list.map(t=>{const b=bookById(t.bookId),s=studentById(t.studentId),late=overdue(t);return `<tr><td><strong>${escapeHTML(b?.title||"Removed book")}</strong><div class="muted-cell">${escapeHTML(b?.id||"")}</div></td><td>${escapeHTML(s?.name||"Unknown")}</td><td>${prettyDate(t.issueDate)}</td><td>${prettyDate(t.dueDate)}</td><td><span class="pill ${t.status==="returned"?"returned":late?"overdue":""}">${t.status==="returned"?"Returned":late?"Overdue":"Issued"}</span></td><td>${t.status==="issued"?`<button class="action-btn" data-return="${escapeHTML(t.id)}">Return book</button>`:`<span class="muted-cell">${t.fine?`Fine: ₹${t.fine}`:"Completed"}</span>`}</td></tr>`}).join("")||'<tr><td colspan="6" class="empty-state">No transactions found.</td></tr>';
}
function renderReports(){
 $("reportTitles").textContent=db.books.length;
 $("reportAvailable").textContent=db.books.reduce((n,b)=>n+available(b),0);
 $("reportReturns").textContent=db.transactions.filter(t=>t.status==="returned").length;
 $("reportLoans").textContent=db.transactions.filter(t=>t.status==="issued").length;
 const list=[...db.transactions].sort((a,b)=>b.issueDate.localeCompare(a.issueDate));
 $("reportHistory").innerHTML=list.length?list.map(activityMarkup).join(""):'<div class="empty-note">No transaction history available.</div>';
}
function renderAll(){renderDashboard();renderBooks();renderStudents();renderTransactions();renderReports();}
function field(label,name,placeholder="",type="text",full=false,required=true){return `<div class="field ${full?"full":""}"><label for="f_${name}">${label}</label><input id="f_${name}" name="${name}" type="${type}" placeholder="${placeholder}" ${required?"required":""}></div>`}
function selectField(label,name,options,full=false){return `<div class="field ${full?"full":""}"><label for="f_${name}">${label}</label><select id="f_${name}" name="${name}" required>${options}</select></div>`}
function openModal(title,fields,mode,id=null,values={}){
 modalMode=mode;editingId=id;$("modalTitle").textContent=title;$("modalFields").innerHTML=fields;$("modalForm").reset();
 Object.entries(values).forEach(([k,v])=>{const el=$("f_"+k);if(el)el.value=v});
 $("modalBackdrop").classList.add("show");
}
function closeModal(){$("modalBackdrop").classList.remove("show");}
function bookForm(b={}){openModal(b.id?"Edit book":"Add a book",field("Book title","title","Enter book title")+field("Author","author","Author name")+field("Book ID","id","e.g. BK106")+selectField("Category","category",["Fiction","Technology","Biography","Science","History","Mystery","Other"].map(x=>`<option ${b.category===x?"selected":""}>${x}</option>`).join(""))+field("Total copies","quantity","e.g. 4","number"),"book",b.id||null,b);}
function studentForm(s={}){const values={bookCount:0,bookOption:"Rent",bookDate:todayISO(),...s};openModal(s.id?"Edit customer":"Add customer",field("Customer name","name","Enter full name", "text",true)+field("Customer ID","id","e.g. CU204")+field("Phone number","phone","10-digit mobile number","tel")+field("Email address","email","customer@gmail.com","email",true)+field("Address / City","address","Enter address or city","text",true)+field("Membership date","membershipDate","","date",true)+field("Number of books","bookCount","Enter quantity","number",true)+selectField("Book option","bookOption",`<option value="Rent">Rent</option><option value="Buy">Buy</option>`,true)+field("Purchase / Rent date","bookDate","","date",true),"student",s.id||null,values);}
function issueForm(){const availableBooks=db.books.filter(b=>available(b)>0);if(!availableBooks.length){toast("No available books to issue.");return}if(!db.students.length){toast("Add a customer before issuing a book.");return}const bOpts=availableBooks.map(b=>`<option value="${escapeHTML(b.id)}">${escapeHTML(b.title)} (${available(b)} available)</option>`).join("");const sOpts=db.students.map(s=>`<option value="${escapeHTML(s.id)}">${escapeHTML(s.name)} — ${escapeHTML(s.id)}</option>`).join("");openModal("Issue a book",selectField("Select book","bookId",bOpts,true)+selectField("Select student","studentId",sOpts,true)+field("Issue date","issueDate", "", "date",true)+field("Due date","dueDate","","date",true),"issue",null,{issueDate:todayISO(),dueDate:addDays(todayISO(),14)});}
$("modalForm").addEventListener("submit",e=>{
 e.preventDefault();const data=Object.fromEntries(new FormData(e.target).entries());
 if(modalMode==="book"){
  data.quantity=Number(data.quantity);if(!data.quantity||data.quantity<1){toast("Enter at least one copy.");return}
  if(editingId){const old=bookById(editingId);if(db.books.some(x=>x.id===data.id&&x.id!==editingId)){toast("Book ID already exists.");return}Object.assign(old,data)}
  else{if(bookById(data.id)){toast("Book ID already exists.");return}db.books.push(data)}
  toast(editingId?"Book updated.":"Book added.");
 }else if(modalMode==="student"){
  data.bookCount=Number(data.bookCount||0);if(!Number.isInteger(data.bookCount)||data.bookCount<0){toast("Enter a valid number of books.");return}
  if(!data.bookDate){toast("Select the purchase / rent date.");return}
  if(editingId){if(db.students.some(x=>x.id===data.id&&x.id!==editingId)){toast("Student ID already exists.");return}Object.assign(studentById(editingId),data)}
  else{if(studentById(data.id)){toast("Student ID already exists.");return}db.students.push(data)}
  toast(editingId?"Customer details updated.":"Customer added successfully.");
 }else if(modalMode==="issue"){
  if(data.dueDate<data.issueDate){toast("Due date cannot be before issue date.");return}
  db.transactions.push({id:"TX"+Date.now(),bookId:data.bookId,studentId:data.studentId,issueDate:data.issueDate,dueDate:data.dueDate,status:"issued",fine:0});toast("Book issued successfully.");
 }
 closeModal();save();
});
$("addBookBtn").onclick=()=>bookForm();$("addStudentBtn").onclick=()=>studentForm();$("issueBookBtn").onclick=issueForm;
$("closeModal").onclick=closeModal;$("cancelModal").onclick=closeModal;
$("modalBackdrop").addEventListener("click",e=>{if(e.target===$("modalBackdrop"))closeModal()});
$("booksTable").addEventListener("click",e=>{
 const edit=e.target.closest("[data-edit-book]"),del=e.target.closest("[data-delete-book]");
 if(edit){const b=bookById(edit.dataset.editBook);bookForm({...b})}
 if(del){const id=del.dataset.deleteBook;if(db.transactions.some(t=>t.bookId===id&&t.status==="issued")){toast("Return issued copies before deleting this book.");return}if(confirm("Delete this book record?")){db.books=db.books.filter(b=>b.id!==id);save();toast("Book deleted.")}}
});
$("studentsTable").addEventListener("click",e=>{
 const edit=e.target.closest("[data-edit-student]"),del=e.target.closest("[data-delete-student]");
 if(edit){const s=studentById(edit.dataset.editStudent);studentForm({...s})}
 if(del){const id=del.dataset.deleteStudent;if(db.transactions.some(t=>t.studentId===id&&t.status==="issued")){toast("This student has an active loan.");return}if(confirm("Delete this student record?")){db.students=db.students.filter(s=>s.id!==id);save();toast("Student deleted.")}}
});
$("transactionsTable").addEventListener("click",e=>{const btn=e.target.closest("[data-return]");if(!btn)return;const t=db.transactions.find(x=>x.id===btn.dataset.return);if(!t)return;const returnDate=todayISO(),lateDays=Math.max(0,Math.floor((new Date(returnDate+"T12:00:00")-new Date(t.dueDate+"T12:00:00"))/86400000)),fine=lateDays*5;if(confirm(`Confirm book return?${fine?`\nLate by ${lateDays} day(s). Fine: ₹${fine} (₹5/day).`:""} `)){t.status="returned";t.returnDate=returnDate;t.fine=fine;save();toast(fine?`Book returned. Fine: ₹${fine}`:"Book returned successfully.")}});
document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>page(b.dataset.page)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>page(b.dataset.goto)));
$("bookSearch").addEventListener("input",renderBooks);$("studentSearch").addEventListener("input",renderStudents);$("transactionSearch").addEventListener("input",renderTransactions);
document.querySelectorAll(".filter-tab").forEach(b=>b.addEventListener("click",()=>{activeFilter=b.dataset.filter;document.querySelectorAll(".filter-tab").forEach(x=>x.classList.toggle("active",x===b));renderTransactions()}));
$("mobileMenu").onclick=()=>$("sidebar").classList.toggle("open");
$("exportBtn").onclick=()=>{const rows=[["Transaction ID","Book","Student","Issue Date","Due Date","Return Date","Status","Fine"]];db.transactions.forEach(t=>rows.push([t.id,bookById(t.bookId)?.title||"",studentById(t.studentId)?.name||"",t.issueDate,t.dueDate,t.returnDate||"",t.status,t.fine||0]));const csv=rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");const blob=new Blob([csv],{type:"text/csv"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="library-transactions.csv";a.click();URL.revokeObjectURL(url);toast("Report exported.");};
$("today").textContent=new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
renderAll();
