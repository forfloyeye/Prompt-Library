export function parseServerArgs(argv) {
  let host = '127.0.0.1'
  let port = 3000
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index]
    if (argument === '--host') host = argv[index + 1] || host
    if (argument.startsWith('--host=')) host = argument.slice(7) || host
    if (argument === '--port') port = Number(argv[index + 1])
    if (argument.startsWith('--port=')) port = Number(argument.slice(7))
  }
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('端口必须是 0—65535 的整数')
  return { host, port }
}
