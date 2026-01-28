// Hàm bất đồng bộ để tải và hiển thị dữ liệu từ server
async function LoadData() {
    try {
        // Gửi yêu cầu GET đến địa chỉ http://localhost:3000/posts để lấy danh sách bài viết
        let res = await fetch('http://localhost:3000/posts');
        
        // Chuyển đổi dữ liệu nhận được từ server (response) sang định dạng JSON
        let posts = await res.json();
        
        // Lấy phần tử HTML có id là "table-body" để chuẩn bị hiển thị dữ liệu
        let body = document.getElementById("table-body");
        
        // Xóa sạch nội dung HTML hiện có trong tbody để tránh trùng lặp dữ liệu cũ
        body.innerHTML = "";
        
        // Sử dụng vòng lặp for...of để duyệt qua từng bài viết (post) trong danh sách posts
        for (const post of posts) {
            // Kiểm tra trạng thái xóa mềm: nếu isDeleted là true thì gạch ngang chữ và làm mờ, ngược lại thì để trống
            let style = post.isDeleted ? "text-decoration: line-through; color: gray;" : "";
            
            // Xác định nút hành động: Nếu đã xóa thì hiện nút Restore, chưa xóa thì hiện nút Delete
            let actionButton = post.isDeleted 
                ? `<button onclick='Restore("${post.id}")'>Khôi phục</button>` 
                : `<button onclick='Delete("${post.id}")'>Xóa</button>`;

            // Thêm một dòng (row) mới vào bảng HTML
            body.innerHTML += `<tr style="${style}">
                <!-- Hiển thị ID của bài viết -->
                <td>${post.id}</td>
                
                <!-- Hiển thị tiêu đề của bài viết -->
                <td>${post.title}</td>
                
                <!-- Hiển thị số lượt xem của bài viết -->
                <td>${post.views}</td>
                
                <!-- Hiển thị nút hành động tương ứng -->
                <td>${actionButton}</td>
            </tr>`;
        }
        // Trả về false (thường dùng để ngăn chặn hành vi mặc định của form nếu có)
        return false;
    } catch (error) {
        // Nếu có lỗi trong quá trình fetch hoặc xử lý, in lỗi ra console
        console.log(error);
    }
}

// Hàm bất đồng bộ để Lưu dữ liệu (bao gồm cả Tạo mới và Cập nhật)
async function Save() {
    // Lấy giá trị ID từ ô input có id="id_txt"
    let id = document.getElementById("id_txt").value;
    
    // Lấy giá trị Title từ ô input có id="title_txt"
    let title = document.getElementById("title_txt").value;
    
    // Lấy giá trị Views từ ô input có id="view_txt"
    let views = document.getElementById("view_txt").value;

    // Kiểm tra nếu người dùng KHÔNG nhập ID (tức là muốn tạo mới tự động)
    if (!id) {
        // --- LOGIC TẠO MỚI VỚI ID TỰ TĂNG ---
        
        // Lấy danh sách toàn bộ bài viết hiện có để tính toán ID mới
        let res = await fetch('http://localhost:3000/posts');
        let posts = await res.json();
        
        // Khởi tạo biến maxId bằng 0
        let maxId = 0;
        
        // Duyệt qua từng bài viết để tìm ID lớn nhất
        for (const post of posts) {
            // Chuyển ID từ chuỗi sang số nguyên để so sánh
            let currentId = parseInt(post.id);
            // Nếu convert thành công (không phải NaN) và lớn hơn maxId hiện tại
            if (!isNaN(currentId) && currentId > maxId) {
                maxId = currentId;
            }
        }
        
        // Tạo ID mới bằng cách cộng 1 vào maxId, sau đó chuyển về chuỗi (theo yêu cầu)
        let newId = (maxId + 1).toString();

        // Gửi yêu cầu POST để tạo bài viết mới
        let createRes = await fetch('http://localhost:3000/posts', {
            method: 'POST', // Phương thức HTTP là POST
            headers: {
                "Content-Type": "application/json" // Khai báo kiểu dữ liệu gửi đi là JSON
            },
            body: JSON.stringify({
                id: newId,      // ID mới tự tăng
                title: title,   // Tiêu đề người dùng nhập
                views: views,   // Lượt xem người dùng nhập
                isDeleted: false // Mặc định là chưa xóa
            })
        });

        // Nếu tạo thành công (status code 200-299)
        if (createRes.ok) {
            console.log("Thêm dữ liệu thành công với ID tự tăng: " + newId);
        }

    } else {
        // --- LOGIC CẬP NHẬT HOẶC TẠO MỚI VỚI ID CỤ THỂ ---
        
        // Kiểm tra xem ID này đã tồn tại trên server chưa
        let getItem = await fetch("http://localhost:3000/posts/" + id);
        
        // Nếu server trả về OK (tức là bài viết đã tồn tại)
        if (getItem.ok) {
            // Lấy dữ liệu cũ để giữ lại trạng thái isDeleted (nếu muốn) hoặc các trường khác
            let oldPost = await getItem.json();

            // Thực hiện Cập nhật bằng phương thức PUT
            let res = await fetch('http://localhost:3000/posts/' + id, {
                method: 'PUT', // PUT dùng để ghi đè/cập nhật tài nguyên
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    title: title, // Cập nhật tiêu đề mới
                    views: views, // Cập nhật views mới
                    // Giữ nguyên trạng thái xóa cũ, hoặc mặc định là false nếu không có
                    isDeleted: oldPost.isDeleted || false 
                })
            });
            
            // Nếu cập nhật thành công
            if (res.ok) {
                console.log("Edit dữ liệu thành công");
            }

        } else {
            // Nếu ID chưa tồn tại -> Thực hiện Tạo mới với ID người dùng đã nhập
            let res = await fetch('http://localhost:3000/posts', {
                method: 'POST', // Phương thức POST
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    id: id,       // Sử dụng ID người dùng nhập
                    title: title,
                    views: views,
                    isDeleted: false // Mặc định chưa xóa
                })
            });
            
            // Nếu tạo thành công
            if (res.ok) {
                console.log("Thêm dữ liệu thành công (với ID tùy chỉnh)");
            }
        }
    }
    
    // Sau khi Lưu xong, gọi hàm LoadData để làm mới bảng hiển thị
    LoadData();
}

// Hàm Xóa mềm bài viết (Soft Delete)
// Tham số id: ID của bài viết cần xóa
async function Delete(id) {
    // Thay vì dùng phương thức DELETE (xóa vĩnh viễn), ta dùng PATCH để cập nhật
    // PATCH cho phép cập nhật một phần dữ liệu
    let res = await fetch('http://localhost:3000/posts/' + id, {
        method: 'PATCH', // Sử dụng PATCH
        headers: {
            "Content-Type": "application/json" // Định dạng JSON
        },
        body: JSON.stringify({
            isDeleted: true // Đặt thuộc tính isDeleted thành true (đã xóa)
        })
    });
    
    // Nếu cập nhật thành công
    if (res.ok) {
        console.log("Xóa mềm thành công (đánh dấu đã xóa)");
    }
    
    // Gọi lại LoadData để cập nhật giao diện (hiển thị gạch ngang)
    LoadData();
}

// Hàm Khôi phục bài viết (Restore)
// Tham số id: ID của bài viết cần khôi phục
async function Restore(id) {
    // Sử dụng PATCH để cập nhật lại isDeleted = false
    let res = await fetch('http://localhost:3000/posts/' + id, {
        method: 'PATCH',
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            isDeleted: false // Đặt thuộc tính isDeleted thành false (chưa xóa)
        })
    });
    
    // Nếu cập nhật thành công
    if (res.ok) {
        console.log("Khôi phục thành công");
    }
    
    // Gọi lại LoadData để cập nhật giao diện
    LoadData();
}

// Gọi hàm LoadData ngay khi file script được nạp để hiển thị dữ liệu ban đầu
LoadData();
