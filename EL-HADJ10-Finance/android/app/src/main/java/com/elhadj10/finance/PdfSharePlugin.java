package com.elhadj10.finance;

import android.content.Intent;
import android.net.Uri;
import android.util.Base64;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;

/**
 * Partage d'un PDF par le sélecteur Android : Mail, WhatsApp, Telegram, Drive…
 * Le fichier est écrit dans le cache privé de l'application puis exposé via
 * FileProvider, sans permission de stockage supplémentaire.
 */
@CapacitorPlugin(name = "PdfShare")
public class PdfSharePlugin extends Plugin {

    @PluginMethod
    public void share(PluginCall call) {
        String encoded = call.getString("base64");
        if (encoded == null || encoded.isEmpty()) {
            call.reject("PDF vide");
            return;
        }
        String fileName = call.getString("fileName", "document.pdf");
        String subject = call.getString("subject", "Document PDF");
        String text = call.getString("text", "");

        try {
            byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
            File directory = new File(getContext().getCacheDir(), "partages");
            if (!directory.exists() && !directory.mkdirs()) {
                call.reject("Impossible de préparer le dossier de partage");
                return;
            }
            String safeName = fileName.replaceAll("[^A-Za-z0-9._-]", "_");
            if (!safeName.toLowerCase().endsWith(".pdf")) safeName += ".pdf";
            File file = new File(directory, safeName);
            try (FileOutputStream output = new FileOutputStream(file)) {
                output.write(bytes);
            }

            Uri uri = FileProvider.getUriForFile(
                    getContext(),
                    getContext().getPackageName() + ".fileprovider",
                    file
            );

            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("application/pdf");
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.putExtra(Intent.EXTRA_SUBJECT, subject);
            if (!text.isEmpty()) send.putExtra(Intent.EXTRA_TEXT, text);
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

            Intent chooser = Intent.createChooser(send, "Partager le PDF");
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(chooser);

            JSObject result = new JSObject();
            result.put("fileName", safeName);
            call.resolve(result);
        } catch (IllegalArgumentException error) {
            call.reject("PDF illisible : " + error.getMessage());
        } catch (Exception error) {
            call.reject("Partage impossible : " + error.getMessage());
        }
    }
}
