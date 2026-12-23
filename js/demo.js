(function () {
  var video = document.getElementById("demo-video");
  var playButton = document.querySelector(".demo-play");
  var chapters = Array.prototype.slice.call(document.querySelectorAll(".chapters [data-start]"));
  if (!video || !playButton || !chapters.length) return;

  var blobReady = null;

  function setOverlay(visible) {
    playButton.hidden = !visible;
  }

  function canSeek() {
    try {
      return video.seekable.length > 0 && video.seekable.end(video.seekable.length - 1) > 1;
    } catch (err) {
      return false;
    }
  }

  function activeIndex(time) {
    var index = 0;
    for (var i = 0; i < chapters.length; i += 1) {
      if (time + 0.05 >= Number(chapters[i].getAttribute("data-start"))) index = i;
    }
    return index;
  }

  function highlight() {
    var current = activeIndex(video.currentTime || 0);
    chapters.forEach(function (button, index) {
      var on = index === current;
      button.classList.toggle("is-active", on);
      if (on) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
  }

  function playWithSound() {
    video.muted = false;
    var attempt = video.play();
    if (attempt && typeof attempt.catch === "function") {
      attempt.catch(function () {});
    }
  }

  function sourceUrl() {
    var source = video.querySelector("source");
    return (source && source.src) || video.currentSrc;
  }

  function ensureSeekable() {
    if (blobReady) return blobReady;
    blobReady = new Promise(function (resolve, reject) {
      whenReady(function () {
        if (canSeek()) {
          resolve();
          return;
        }
        fetch(sourceUrl()).then(function (response) {
          if (!response.ok) throw new Error("Could not load the walkthrough video.");
          return response.blob();
        }).then(function (blob) {
          var objectUrl = URL.createObjectURL(blob);
          video.addEventListener("loadedmetadata", function () { resolve(); }, { once: true });
          video.addEventListener("error", function () { reject(new Error("Walkthrough video failed to load.")); }, { once: true });
          video.src = objectUrl;
        }).catch(reject);
      });
    });
    return blobReady;
  }

  function whenReady(done) {
    if (video.readyState >= 1) done();
    else video.addEventListener("loadedmetadata", done, { once: true });
  }

  function seekAndPlay(seconds) {
    ensureSeekable().then(function () {
      whenReady(function () {
        video.currentTime = seconds;
        highlight();
        playWithSound();
      });
    }).catch(function () {});
  }

  playButton.addEventListener("click", function () {
    playWithSound();
  });

  video.addEventListener("play", function () {
    setOverlay(false);
  });
  video.addEventListener("pause", function () {
    setOverlay(true);
  });
  video.addEventListener("ended", function () {
    setOverlay(true);
    highlight();
  });
  video.addEventListener("timeupdate", highlight);
  video.addEventListener("seeked", highlight);

  chapters.forEach(function (button) {
    button.addEventListener("click", function () {
      seekAndPlay(Number(button.getAttribute("data-start")));
    });
  });

  setOverlay(video.paused);
  highlight();
})();
