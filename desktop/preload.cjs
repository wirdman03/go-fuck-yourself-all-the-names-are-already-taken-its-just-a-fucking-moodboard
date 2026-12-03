'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('moodboardDesktop',Object.freeze({
 loadConnection:()=>ipcRenderer.invoke('moodboard:connection:load'),
 saveConnection:record=>ipcRenderer.invoke('moodboard:connection:save',record),
 onEditorCommand:callback=>{const listener=(_event,command)=>{if(['undo','redo'].includes(command))callback(command);};ipcRenderer.on('moodboard:editor-command',listener);return()=>ipcRenderer.removeListener('moodboard:editor-command',listener);},
 clearConnection:()=>ipcRenderer.invoke('moodboard:connection:clear'),
}));
