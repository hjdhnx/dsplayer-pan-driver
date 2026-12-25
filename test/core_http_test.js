'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const http = require('../lib/core/http');

// http.get 经 module.exports.request 分发：只替身 request，让真实的 get 跑起来
test('http.get(url, headers)：headers 必须随请求发出（百度登录「验证已失效」真因）', async () => {
  const originalRequest = http.request;
  const calls = [];
  http.request = async (method, url, options = {}) => {
    calls.push({ method, url, options });
    return new http.HttpResult(200, '{}');
  };
  try {
    await http.get('https://example.com/a', { Cookie: 'BDUSS=x', 'User-Agent': 'ua/1' });
    await http.get('https://example.com/b', { Cookie: 'BDUSS=x' }, { followRedirects: false });
    await http.get('https://example.com/c', { headers: { Cookie: 'BDUSS=y' }, timeout: 5 });
    assert.equal(calls[0].method, 'GET');
    assert.deepEqual(calls[0].options.headers, { Cookie: 'BDUSS=x', 'User-Agent': 'ua/1' });
    assert.deepEqual(calls[1].options.headers, { Cookie: 'BDUSS=x' });
    assert.equal(calls[1].options.followRedirects, false, '第三参的选项与 headers 合并');
    assert.deepEqual(calls[2].options.headers, { Cookie: 'BDUSS=y' });
    assert.equal(calls[2].options.timeout, 5, 'options 形态照常透传');
  } finally {
    http.request = originalRequest;
  }
});
