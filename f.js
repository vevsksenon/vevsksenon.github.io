(function () {
  var proxy = 'http://2.56.123.213:8090/';
  var okhttp = 'okhttp/3.10.0';
  
  Lampa.Storage.set('online_mod_proxy_other', 'true');
  Lampa.Storage.set('online_mod_proxy_other_url', proxy);
  Lampa.Storage.set('online_mod_proxy_filmix', 'true');
  
  function hostOf(url) {
    var match = String(url).match(/^https?:\/\/([^\/?#]+)/i);
    return match ? match[1].split(':')[0].toLowerCase() : '';
  }
  
  function throughProxy(url) {
    if (typeof url !== 'string' || url.indexOf(proxy) === 0) return url;
    var host = hostOf(url);
    if (!host || host.indexOf('filmix') === -1) return url;
    var ua = host.indexOf('filmixapp.') === 0 ? okhttp : 'Mozilla/5.0';
    var prefix = 'param/User-Agent=' + encodeURIComponent(ua) + '/';
    if (host.indexOf('filmixapp.') !== 0) {
      var origin = 'https://' + host;
      prefix += 'param/Origin=' + encodeURIComponent(origin) + '/';
      prefix += 'param/Referer=' + encodeURIComponent(origin + '/') + '/';
      prefix += 'param/X-Requested-With=' + encodeURIComponent('XMLHttpRequest') + '/';
    }
    return proxy + prefix + url;
  }
  
  if (typeof Lampa.Reguest === 'function') {
    var Orig = Lampa.Reguest;
    var Wrapped = function () {
      var req = new Orig();
      ['native', 'silent', 'get', 'post'].forEach(function (method) {
        if (typeof req[method] !== 'function') return;
        var orig = req[method];
        req[method] = function () {
          var args = Array.prototype.slice.call(arguments);
          if (typeof args[0] === 'string') args[0] = throughProxy(args[0]);
          return orig.apply(req, args);
        };
      });
      return req;
    };
    Wrapped.prototype = Orig.prototype;
    Lampa.Reguest = Wrapped;
  }

  var originProxy = proxy + 'param/Origin=' + encodeURIComponent('https://cdnvideohub.com') + '/';

  function withOrigin(url) {
    return typeof url === 'string' && url.indexOf('https://plapi.cdnvideohub.com/') === 0 ? originProxy + url : url;
  }

  if (typeof Lampa.Reguest === 'function') {
    var Reguest = Lampa.Reguest;
    var ReguestWithOrigin = function () {
      var req = new Reguest();
      ['native', 'silent'].forEach(function (method) {
        var orig = req[method];
        if (typeof orig !== 'function') return;
        req[method] = function (url) {
          var args = Array.prototype.slice.call(arguments);
          args[0] = withOrigin(url);
          return orig.apply(req, args);
        };
      });
      return req;
    };
    ReguestWithOrigin.prototype = Reguest.prototype;
    Lampa.Reguest = ReguestWithOrigin;
  }

  var filmixStream = /^https?:\/\/[^\/]+\/s\/[^\/]+\/.+\.mp4(\?|$)/i;

  function streamThroughProxy(url) {
    return typeof url === 'string' && url.indexOf(proxy) !== 0 && filmixStream.test(url) ? proxy + url : url;
  }

  function proxyStreams(item) {
    if (!item || typeof item !== 'object') return;
    item.url = streamThroughProxy(item.url);
    if (item.quality && typeof item.quality === 'object') {
      Object.keys(item.quality).forEach(function (name) {
        item.quality[name] = streamThroughProxy(item.quality[name]);
      });
    }
  }

  if (Lampa.Player) {
    ['play', 'playlist'].forEach(function (method) {
      var orig = Lampa.Player[method];
      if (typeof orig !== 'function') return;
      Lampa.Player[method] = function (data) {
        if (Array.isArray(data)) data.forEach(proxyStreams);
        else proxyStreams(data);
        if (data && Array.isArray(data.playlist)) data.playlist.forEach(proxyStreams);
        return orig.apply(this, arguments);
      };
    });
  }

  var script = document.createElement('script');
  script.src = 'https://nb557.github.io/plugins/online_mod.js';
  script.onload = function () {
    Lampa.Storage.set('online_mod_proxy_other', 'true');
    Lampa.Storage.set('online_mod_proxy_other_url', proxy);
    Lampa.Storage.set('online_mod_proxy_filmix', 'true');
  };
  document.head.appendChild(script);
})();
