package com.kowawa.app;

import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Keep every page clear of the status bar, the navigation buttons and the keyboard, whatever its own CSS does:
        // the window is padded by those insets and the page is told there are none. Replaces Capacitor's own listener.
        View decor = getWindow().getDecorView();
        decor.setBackgroundColor(0xFF0A0A0A);
        ViewCompat.setOnApplyWindowInsetsListener(decor, (view, insets) -> {
            int bars = WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout();
            Insets system = insets.getInsets(bars);
            Insets keyboard = insets.getInsets(WindowInsetsCompat.Type.ime());
            boolean keyboardShown = insets.isVisible(WindowInsetsCompat.Type.ime());
            view.setPadding(system.left, system.top, system.right, keyboardShown ? Math.max(keyboard.bottom, system.bottom) : system.bottom);
            return new WindowInsetsCompat.Builder(insets)
                .setInsets(bars, Insets.NONE)
                .setInsets(WindowInsetsCompat.Type.ime(), Insets.NONE)
                .build();
        });
        ViewCompat.requestApplyInsets(decor);

        // Back closes whatever is on top in the page (a menu, a sheet, a chat) and only then leaves the app, without
        // ending it: the page says whether it used the press (window.__kowawaBack, src/lib/kowawa-app.ts).
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView web = getBridge() == null ? null : getBridge().getWebView();
                if (web == null) { moveTaskToBack(true); return; }
                web.evaluateJavascript(
                    "(function(){try{return !!(window.__kowawaBack&&window.__kowawaBack())}catch(e){return false}})()",
                    used -> { if (!"true".equals(used)) moveTaskToBack(true); }
                );
            }
        });
    }
}
