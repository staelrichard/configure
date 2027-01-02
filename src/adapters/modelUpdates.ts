// Offline, data-only update format. No executable code, endpoints, or credentials.
export type ModelUpdate={schema:1;model:'vsol-2802'|'vsol-323h'|'maxprint-1200gm-fxs';revision:number;wifiPolicy:'vsol-original'|'global-selector-preserve';wanPolicy:'named-apply'|'unique-apply'|'voip-internet'}
const keys=['vsol-2802','vsol-323h','maxprint-1200gm-fxs'] as const
export const modelKeys=keys
export const defaultProfile=(model:ModelUpdate['model']):ModelUpdate=>({schema:1,model,revision:1,wifiPolicy:model!=='vsol-2802'?'global-selector-preserve':'vsol-original',wanPolicy:model==='vsol-323h'?'voip-internet':model==='maxprint-1200gm-fxs'?'unique-apply':'named-apply'})
export function parseModelUpdate(input:unknown):ModelUpdate {
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Arquivo de perfil inválido.')
 const p=input as Record<string,unknown>
 if(Object.keys(p).sort().join(',')!=='model,revision,schema,wanPolicy,wifiPolicy'||p.schema!==1||!keys.includes(p.model as ModelUpdate['model'])||typeof p.revision!=='number'||!Number.isSafeInteger(p.revision)||p.revision<1||p.revision>999999||typeof p.wifiPolicy!=='string'||!['vsol-original','global-selector-preserve'].includes(String(p.wifiPolicy))||typeof p.wanPolicy!=='string'||!['named-apply','unique-apply','voip-internet'].includes(String(p.wanPolicy))||(p.model==='vsol-323h')!==(p.wanPolicy==='voip-internet'))throw Error('Perfil incompatível com este motor. Nenhuma alteração aplicada.')
 return {schema:1,model:p.model as ModelUpdate['model'],revision:p.revision,wifiPolicy:p.wifiPolicy as ModelUpdate['wifiPolicy'],wanPolicy:p.wanPolicy as ModelUpdate['wanPolicy']}
}
const storageKey=(model:ModelUpdate['model'])=>'configure-model-profile-v1:'+model
export function getModelUpdate(model:ModelUpdate['model']):ModelUpdate {
 try{const raw=localStorage.getItem(storageKey(model));if(raw){const p=parseModelUpdate(JSON.parse(raw));if(p.model===model&&p.revision>1)return p}}catch{}
 return defaultProfile(model)
}
export function importModelUpdate(raw:string):ModelUpdate {
 if(raw.length>8192)throw Error('Arquivo excede o limite de 8 KB.')
 const p=parseModelUpdate(JSON.parse(raw))
 if(p.revision<=getModelUpdate(p.model).revision)throw Error('A revisão precisa ser mais recente que o perfil instalado.')
 localStorage.setItem(storageKey(p.model),JSON.stringify(p))
 return p
}
export function resetModelUpdate(model:ModelUpdate['model']){localStorage.removeItem(storageKey(model))}
