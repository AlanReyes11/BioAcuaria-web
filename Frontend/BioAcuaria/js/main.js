export async function apiRequest(endpoint, method = "POST", body = null) {
  const url = `http://localhost:3000/api/${endpoint}`; // endpoints del backend
  const options = {
    method,
    headers: { "Content-Type": "application/json" }
  };
  if (body) options.body = JSON.stringify(body);

  const res = await fetch(url, options);
  return res.json();
}
