package com.elhadj10.finance;

import android.os.Bundle;
import android.view.WindowManager;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(BiometricAuthPlugin.class);
        registerPlugin(PdfSharePlugin.class);
        super.onCreate(savedInstanceState);

        // FLAG_SECURE : bloque les captures d'écran et masque l'aperçu dans les
        // applications récentes, y compris sur l'écran de verrouillage.
        getWindow().setFlags(
            WindowManager.LayoutParams.FLAG_SECURE,
            WindowManager.LayoutParams.FLAG_SECURE
        );
    }
}
