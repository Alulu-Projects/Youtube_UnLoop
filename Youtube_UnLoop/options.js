"use strict";
const defaults={instances:["https://inv.nadeko.net","https://invidious.nerdvpn.de","https://yt.chocolatemoo53.com","https://invidious.tiekoetter.com"],blockedWords:[],blockedChannels:[],hideShorts:true,hideHome:true,shuffle:true};
const $=id=>document.getElementById(id);
function split(s){return s.split(/[\n,]+/).map(x=>x.trim()).filter(Boolean)}
function save(){const instances=[...document.querySelectorAll(".instance input")].map(x=>x.value.trim().replace(/\/+$/ ,"")).filter(x=>/^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(x));
 const s={instances:instances.length?instances:defaults.instances,blockedWords:split($("blockedWords").value),blockedChannels:split($("blockedChannels").value),youtubeApiKey:$("youtubeApiKey").value.trim(),hideShorts:$("hideShorts").checked,hideHome:$("hideHome").checked,shuffle:$("shuffle").checked};
 chrome.storage.local.set({aluluSettings:s},()=>{$("status").textContent="Guardado";setTimeout(()=>$("status").textContent="",1800)});
}
function addRow(value){const d=document.createElement("div");d.className="instance";const i=document.createElement("input");i.type="url";i.value=value;i.placeholder="https://instancia.example";const b=document.createElement("button");b.textContent="×";b.title="Eliminar";b.addEventListener("click",()=>d.remove());d.append(i,b);$("instances").append(d)}
$("add").addEventListener("click",()=>addRow(""));
$("save").addEventListener("click",save);
chrome.storage.local.get("aluluSettings",r=>{const s={...defaults,...(r.aluluSettings||{})};s.instances.forEach(addRow);$("youtubeApiKey").value=s.youtubeApiKey||"";$("blockedWords").value=(s.blockedWords||[]).join(", ");$("blockedChannels").value=(s.blockedChannels||[]).join(", ");$("hideShorts").checked=s.hideShorts;$("hideHome").checked=s.hideHome;$("shuffle").checked=s.shuffle});