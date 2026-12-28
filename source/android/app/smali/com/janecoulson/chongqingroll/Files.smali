.class public Lcom/janecoulson/chongqingroll/Files;
.super Landroid/webkit/WebViewClient;

.field private final a:Landroid/app/Activity;

.method public constructor <init>(Landroid/app/Activity;)V
    .locals 0
    invoke-direct {p0}, Landroid/webkit/WebViewClient;-><init>()V
    iput-object p1, p0, Lcom/janecoulson/chongqingroll/Files;->a:Landroid/app/Activity;
    return-void
.end method

.method private static mime(Ljava/lang/String;)Ljava/lang/String;
    .locals 1
    const-string v0, ".html"
    invoke-virtual {p0, v0}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z
    move-result v0
    if-eqz v0, :n1
    const-string v0, "text/html"
    return-object v0
    :n1
    const-string v0, ".js"
    invoke-virtual {p0, v0}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z
    move-result v0
    if-eqz v0, :n2
    const-string v0, "text/javascript"
    return-object v0
    :n2
    const-string v0, ".webp"
    invoke-virtual {p0, v0}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z
    move-result v0
    if-eqz v0, :n3
    const-string v0, "image/webp"
    return-object v0
    :n3
    const-string v0, ".jpg"
    invoke-virtual {p0, v0}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z
    move-result v0
    if-eqz v0, :n4
    const-string v0, "image/jpeg"
    return-object v0
    :n4
    const-string v0, ".png"
    invoke-virtual {p0, v0}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z
    move-result v0
    if-eqz v0, :n5
    const-string v0, "image/png"
    return-object v0
    :n5
    const-string v0, ".mp3"
    invoke-virtual {p0, v0}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z
    move-result v0
    if-eqz v0, :n6
    const-string v0, "audio/mpeg"
    return-object v0
    :n6
    const-string v0, ".webmanifest"
    invoke-virtual {p0, v0}, Ljava/lang/String;->endsWith(Ljava/lang/String;)Z
    move-result v0
    if-eqz v0, :n7
    const-string v0, "application/manifest+json"
    return-object v0
    :n7
    const-string v0, "application/octet-stream"
    return-object v0
.end method

.method public shouldInterceptRequest(Landroid/webkit/WebView;Landroid/webkit/WebResourceRequest;)Landroid/webkit/WebResourceResponse;
    .locals 7
    invoke-interface {p2}, Landroid/webkit/WebResourceRequest;->getUrl()Landroid/net/Uri;
    move-result-object v0
    const-string v1, "rolling-spjb.onrender.com"
    invoke-virtual {v0}, Landroid/net/Uri;->getHost()Ljava/lang/String;
    move-result-object v2
    invoke-virtual {v1, v2}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v1
    if-eqz v1, :net
    invoke-virtual {v0}, Landroid/net/Uri;->getPath()Ljava/lang/String;
    move-result-object v0
    if-eqz v0, :root
    const-string v1, "/"
    invoke-virtual {v1, v0}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v1
    if-eqz v1, :named
    :root
    const-string v0, "/index.html"
    :named
    :try_start
    iget-object v1, p0, Lcom/janecoulson/chongqingroll/Files;->a:Landroid/app/Activity;
    invoke-virtual {v1}, Landroid/app/Activity;->getAssets()Landroid/content/res/AssetManager;
    move-result-object v1
    const-string v2, "www"
    invoke-virtual {v2, v0}, Ljava/lang/String;->concat(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v2
    invoke-virtual {v1, v2}, Landroid/content/res/AssetManager;->open(Ljava/lang/String;)Ljava/io/InputStream;
    move-result-object v3
    invoke-static {v0}, Lcom/janecoulson/chongqingroll/Files;->mime(Ljava/lang/String;)Ljava/lang/String;
    move-result-object v4
    const-string v5, "utf-8"
    new-instance v6, Landroid/webkit/WebResourceResponse;
    invoke-direct {v6, v4, v5, v3}, Landroid/webkit/WebResourceResponse;-><init>(Ljava/lang/String;Ljava/lang/String;Ljava/io/InputStream;)V
    :try_end
    .catch Ljava/io/IOException; {:try_start .. :try_end} :missing
    return-object v6
    :missing
    move-exception v0
    :net
    const/4 v0, 0x0
    return-object v0
.end method
