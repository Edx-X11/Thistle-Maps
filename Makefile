# make && ./build/thistle-maps     Linux or FreeBSD, with WebKitGTK 4.1
BUILD ?= build
PKG ?= webkit2gtk-4.1
$(BUILD)/thistle-maps: linux/main.c VERSION
	mkdir -p $(BUILD)
	$(CC) -O2 -Wall -Wno-deprecated-declarations $(CFLAGS) -DVERSION=\"`cat VERSION`\" linux/main.c -o $(BUILD)/thistle-maps `pkg-config --cflags --libs $(PKG)` $(LDFLAGS)
	[ -e $(BUILD)/web ] || ln -s ../web $(BUILD)/web
