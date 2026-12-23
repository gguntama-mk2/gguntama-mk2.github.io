/* 解体新書：サイトで選んだデザイン（色）を、描画の前に反映する（ほかのページと同じ保存先を読むだけ） */
(function(){try{var t=localStorage.getItem("tekken-checksheet-theme");if(/^(navy|heat|gold|steel|jade|dojo)$/.test(t))document.documentElement.setAttribute("data-theme",t);}catch(e){}})();
