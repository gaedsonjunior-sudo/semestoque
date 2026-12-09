let html5QrCode = null;

function carregarQrLib() {
  if (window.Html5Qrcode) return Promise.resolve();
  return new Promise((ok, falha) => {
    const sc = document.createElement('script');
    sc.src = 'https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js';
    sc.onload = ok; sc.onerror = () => falha(new Error('Não foi possível carregar o leitor de código de barras'));
    document.head.appendChild(sc);
  });
}

window.iniciarScanner = async function(btn) {
  if (btn && btn.disabled) return;
  const doneScan = setBtnLoading(btn, null, true);
  console.log("=== INICIANDO SCANNER ===");
  
  const modal = document.getElementById("scannerModal");
  modal.style.display = "block";
  
  // Limpa o container e prepara layout centralizado
  const container = document.getElementById('scannerVideo');
  container.innerHTML = `
    <div style="
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      width: 100%;
    ">
      <div id="reader" style="width: 90%; max-width: 500px;"></div>
    </div>
  `;
  
  try {
    await carregarQrLib();
    // Cria instância do Html5Qrcode
    html5QrCode = new Html5Qrcode("reader");
    
    console.log("Solicitando câmera...");
    
    // Inicia a câmera
    await html5QrCode.start(
      { facingMode: "environment" }, // Usa câmera traseira
      {
        fps: 10,
        qrbox: function(viewfinderWidth, viewfinderHeight) {
          // Retângulo responsivo - 70% da largura, altura fixa
          let qrboxWidth = Math.min(viewfinderWidth * 0.7, 300);
          return {
            width: qrboxWidth,
            height: 150
          };
        },
        aspectRatio: 1.777778,
        formatsToSupport: [
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
        ]
      },
      (decodedText, decodedResult) => {
        // Sucesso ao ler código
        console.log("✅ Código detectado:", decodedText);
        
        // Vibração
        if (navigator.vibrate) {
          navigator.vibrate(200);
        }
        
        // Preenche o campo
        document.getElementById("codigoBarras").value = decodedText;
        
        // Mostra feedback
        mostrarFeedbackSucesso(decodedText);
        
        // Fecha o scanner
        setTimeout(() => {
          fecharScanner();
        }, 1000);
      },
      (errorMessage) => {
        // Erro de leitura - ignora (é normal não ler sempre)
      }
    );
    
    console.log("✅ Scanner iniciado com sucesso!");
    doneScan();
    
  } catch (err) {
    doneScan();
    console.error("❌ Erro ao iniciar câmera:", err);
    fecharScanner();
    showMessage("Não foi possível abrir a câmera. Verifique a permissão, se o site está em HTTPS e se nenhum outro app está usando a câmera.", "error");
  }
}

function mostrarFeedbackSucesso(code) {
  const feedback = document.createElement('div');
  feedback.className = 'scan-ok';
  feedback.innerHTML = 'Código lido<small>' + String(code).replace(/[<>&]/g, '') + '</small>';
  
  document.body.appendChild(feedback);
  
  setTimeout(() => {
    if (feedback.parentNode) {
      feedback.remove();
    }
  }, 1000);
}

window.fecharScanner = async function(btn) {
  const doneClose = setBtnLoading(btn, 'Fechando...');
  console.log("=== FECHANDO SCANNER ===");
  
  const modal = document.getElementById("scannerModal");
  
  // Para o scanner
  if (html5QrCode) {
    try {
      await html5QrCode.stop();
      console.log("✅ Scanner parado");
    } catch (e) {
      console.log("Erro ao parar scanner:", e);
    }
    html5QrCode = null;
  }
  
  // Limpa o container
  const container = document.getElementById('scannerVideo');
  if (container) {
    container.innerHTML = '';
  }
  
  modal.style.display = "none";
  doneClose();
}

// Fechar scanner ao pressionar ESC
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    fecharScanner();
  }
});
