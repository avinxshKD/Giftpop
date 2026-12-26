const proxy = {
  fetch: (request, env) => env.APP.fetch(request),
};

export default proxy;
