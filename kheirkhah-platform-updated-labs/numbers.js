const clinicNumberFormatter = new Intl.NumberFormat('fa-IR',{useGrouping:true});
const clinicNumber = value => clinicNumberFormatter.format(value);

function clinicGroupedDigits(value) {
  if (!/^[0-9۰-۹٠-٩,٬\s]*$/.test(value)) return value;
  const digits = value.replace(/[0-9۰-۹٠-٩]/g,digit=>
    '۰۱۲۳۴۵۶۷۸۹'['0123456789۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩'.indexOf(digit)%10]).replace(/[,٬\s]/g,'');
  return digits.replace(/(?<=[۰-۹])(?=(?:[۰-۹]{3})+(?![۰-۹]))/g,'٬');
}

document.addEventListener('input', event=>{
  const input=event.target;
  if(!input.matches('input[data-grouped-number]')||event.isComposing)return;
  const value=input.value;
  const grouped=clinicGroupedDigits(value);
  if(grouped===value)return;
  const digitCount=position=>(value.slice(0,position).match(/[0-9۰-۹٠-٩]/g)||[]).length;
  const positionFor=count=>{
    if(!count)return 0;
    let seen=0;
    for(let i=0;i<grouped.length;i++){
      if(grouped[i]!=='٬'&&++seen===count)return i+1;
    }
    return grouped.length;
  };
  const start=positionFor(digitCount(input.selectionStart));
  const end=positionFor(digitCount(input.selectionEnd));
  input.value=grouped;
  input.setSelectionRange(start,end);
},true);
