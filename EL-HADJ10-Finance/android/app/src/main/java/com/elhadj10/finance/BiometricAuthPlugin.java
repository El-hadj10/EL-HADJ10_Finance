package com.elhadj10.finance;

import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.concurrent.Executor;

/**
 * Déverrouillage par empreinte (ou code de l'appareil) via BiometricPrompt.
 * Petit plugin maison : aucune dépendance JavaScript tierce à installer.
 */
@CapacitorPlugin(name = "BiometricAuth")
public class BiometricAuthPlugin extends Plugin {

    private static final int ALLOWED_AUTHENTICATORS =
            BiometricManager.Authenticators.BIOMETRIC_STRONG
                    | BiometricManager.Authenticators.DEVICE_CREDENTIAL;

    private boolean promptOpen = false;

    @PluginMethod
    public void isAvailable(PluginCall call) {
        BiometricManager manager = BiometricManager.from(getContext());
        boolean biometric = manager.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG)
                == BiometricManager.BIOMETRIC_SUCCESS;
        boolean credential = manager.canAuthenticate(BiometricManager.Authenticators.DEVICE_CREDENTIAL)
                == BiometricManager.BIOMETRIC_SUCCESS;

        JSObject ret = new JSObject();
        ret.put("biometric", biometric);
        ret.put("credential", credential);
        ret.put("available", biometric);
        call.resolve(ret);
    }

    @PluginMethod
    public void authenticate(final PluginCall call) {
        if (promptOpen) {
            call.reject("Une demande d'empreinte est déjà en cours");
            return;
        }

        if (!(getActivity() instanceof FragmentActivity)) {
            call.reject("Activité indisponible pour l'empreinte");
            return;
        }

        final FragmentActivity activity = (FragmentActivity) getActivity();
        promptOpen = true;
        call.setKeepAlive(true);

        final BiometricPrompt.AuthenticationCallback callback = new BiometricPrompt.AuthenticationCallback() {
            @Override
            public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                promptOpen = false;
                JSObject ret = new JSObject();
                ret.put("success", true);
                call.resolve(ret);
            }

            @Override
            public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                promptOpen = false;
                JSObject ret = new JSObject();
                ret.put("success", false);
                ret.put("code", errorCode);
                ret.put("error", errString.toString());
                call.resolve(ret);
            }
        };

        // BiometricPrompt manipule des fragments : il doit être lancé sur le thread principal.
        activity.runOnUiThread(() -> {
            try {
                Executor executor = ContextCompat.getMainExecutor(getContext());
                BiometricPrompt prompt = new BiometricPrompt(activity, executor, callback);
                BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                        .setTitle("EL-HADJ10 Finance")
                        .setSubtitle("Déverrouillez avec votre empreinte")
                        .setAllowedAuthenticators(ALLOWED_AUTHENTICATORS)
                        .build();
                prompt.authenticate(info);
            } catch (Exception error) {
                promptOpen = false;
                call.reject("Empreinte indisponible : " + error.getMessage());
            }
        });
    }
}
