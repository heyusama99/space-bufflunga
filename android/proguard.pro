-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }
# Created by name inside the ads library: without these the release build crashes at launch.
-keep class * extends androidx.room.RoomDatabase { <init>(); }
-keep class * implements androidx.startup.Initializer { <init>(); }
-keep class * extends androidx.work.ListenableWorker { <init>(...); }
-keep class * extends androidx.work.InputMerger { <init>(); }
