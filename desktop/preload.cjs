'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('moodboardDesktop',Object.freeze({
 loadConnection:()=>ipcRenderer.invoke('moodboard:connection:load'),
 saveConnection:record=>ipcRenderer.invoke('moodboard:connection:save',record),
 clearConnection:()=>ipcRenderer.invoke('moodboard:connection:clear'),
}));
